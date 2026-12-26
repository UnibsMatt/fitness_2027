import uuid
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import by_shown_name, italian_exercise_name
from app.core.errors import Conflict, DomainError, NotFound
from app.models import (
    Challenge,
    ChallengeWeek,
    Exercise,
    Workout,
    WorkoutExercise,
    WorkoutLog,
    WorkoutSet,
)
from app.repositories import workouts as repo
from app.schemas.training import (
    ExerciseOut,
    PreviousOut,
    ReplaceExerciseInput,
    SetInput,
    SetOut,
    WorkoutExerciseOut,
    WorkoutLogIO,
    WorkoutOut,
    WorkoutSummaryOut,
)
from app.services.challenge.plans import fit_session, week_target
from app.services.training.prescription import WARM_UP_MINUTES, Target, estimated_seconds
from app.services.training.selection import candidates, is_available, owned_equipment
from app.services.training.suggestions import suggest

MAX_SETS = 10


def summary(workout: Workout, today: date) -> WorkoutSummaryOut:
    seconds = sum(
        estimated_seconds(
            Target(e.target_sets, e.target_min, e.target_max, e.rest_seconds), e.exercise.unit
        )
        for e in workout.exercises
    )
    missed = workout.status != "completed" and workout.scheduled_on < today
    return WorkoutSummaryOut(
        id=workout.id,
        title=workout.title,
        scheduled_on=workout.scheduled_on,
        status="missed" if missed else workout.status,
        week_number=workout.week.number,
        phase=workout.week.phase,
        is_deload=workout.week.is_deload,
        exercise_count=len(workout.exercises),
        set_count=sum(e.target_sets for e in workout.exercises),
        completed_sets=sum(len(e.sets) for e in workout.exercises),
        estimated_minutes=WARM_UP_MINUTES + round(seconds / 60),
    )


def _exercise_out(
    ctx: UserContext, workout: Workout, item: WorkoutExercise, last: WorkoutExercise | None
) -> WorkoutExerciseOut:
    exercise = item.exercise
    advice = suggest(
        load_kind=exercise.load_kind,
        unit=exercise.unit,
        target_min=item.target_min,
        target_max=item.target_max,
        previous=last.sets if last else [],
        previous_target_sets=last.target_sets if last else 0,
        decision=workout.week.adaptation,
        is_deload=workout.week.is_deload,
        is_minor=ctx.policy.is_minor,
        had_pain=bool(last and last.workout.log and last.workout.log.had_pain),
    )
    return WorkoutExerciseOut(
        id=item.id,
        position=item.position,
        exercise=ExerciseOut.model_validate(exercise),
        target_sets=item.target_sets,
        target_min=item.target_min,
        target_max=item.target_max,
        rest_seconds=item.rest_seconds,
        suggested_weight_kg=advice.weight_kg,
        suggestion=advice.text,
        previous=PreviousOut(
            date=last.workout.scheduled_on, sets=[SetOut.model_validate(s) for s in last.sets]
        )
        if last
        else None,
        sets=[SetOut.model_validate(s) for s in item.sets],
    )


def detail(db: Session, ctx: UserContext, workout: Workout) -> WorkoutOut:
    last = repo.last_performances(
        db, ctx.user.id, [e.exercise_id for e in workout.exercises], workout
    )
    return WorkoutOut(
        **summary(workout, ctx.today).model_dump(),
        started_at=workout.started_at,
        completed_at=workout.completed_at,
        exercises=[
            _exercise_out(ctx, workout, e, last.get(e.exercise_id)) for e in workout.exercises
        ],
        log=WorkoutLogIO.model_validate(workout.log) if workout.log else None,
        notices=list(ctx.policy.notices),
    )


def find(db: Session, ctx: UserContext, workout_id: uuid.UUID) -> Workout:
    workout = repo.get(db, ctx.user.id, workout_id)
    if not workout:
        raise NotFound("Workout not found.")
    return workout


def _find_item(workout: Workout, item_id: uuid.UUID) -> WorkoutExercise:
    for item in workout.exercises:
        if item.id == item_id:
            return item
    raise NotFound("Exercise not found in this workout.")


def _ensure_started(ctx: UserContext, workout: Workout) -> None:
    if workout.scheduled_on > ctx.today:
        raise Conflict("This workout is planned for a later day. Move it to today to start now.")
    if workout.status == "planned":
        workout.status = "started"
        workout.started_at = datetime.now(UTC)


def start(db: Session, ctx: UserContext, workout_id: uuid.UUID) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    _ensure_started(ctx, workout)
    db.commit()
    return detail(db, ctx, workout)


def log_set(
    db: Session,
    ctx: UserContext,
    workout_id: uuid.UUID,
    item_id: uuid.UUID,
    number: int,
    data: SetInput,
) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    item = _find_item(workout, item_id)
    if not 1 <= number <= min(MAX_SETS, len(item.sets) + 1):
        raise DomainError("Log the previous set first.")
    _ensure_started(ctx, workout)
    weight = None if item.exercise.load_kind == "bodyweight" else data.weight_kg
    existing = next((s for s in item.sets if s.set_number == number), None)
    if existing:
        existing.amount, existing.weight_kg = data.amount, weight
    else:
        item.sets.append(WorkoutSet(set_number=number, amount=data.amount, weight_kg=weight))
    db.commit()
    return detail(db, ctx, workout)


def delete_set(
    db: Session, ctx: UserContext, workout_id: uuid.UUID, item_id: uuid.UUID, number: int
) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    item = _find_item(workout, item_id)
    kept = [(s.amount, s.weight_kg) for s in item.sets if s.set_number != number]
    if len(kept) == len(item.sets):
        raise NotFound("Set not found.")
    item.sets.clear()
    db.flush()  # frees the (exercise, number) keys before renumbering
    item.sets.extend(
        WorkoutSet(set_number=n, amount=amount, weight_kg=weight)
        for n, (amount, weight) in enumerate(kept, start=1)
    )
    db.commit()
    return detail(db, ctx, workout)


def complete(
    db: Session, ctx: UserContext, workout_id: uuid.UUID, data: WorkoutLogIO
) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    _ensure_started(ctx, workout)
    if not any(e.sets for e in workout.exercises):
        raise DomainError("Log at least one set before you finish.")
    if workout.log is None:
        workout.log = WorkoutLog()
    for name, value in data.model_dump().items():
        setattr(workout.log, name, value)
    workout.status = "completed"
    workout.completed_at = workout.completed_at or datetime.now(UTC)
    db.commit()
    return detail(db, ctx, workout)


def reschedule(db: Session, ctx: UserContext, workout_id: uuid.UUID, day: date) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    if workout.status != "planned":
        raise Conflict("Only workouts you haven't started can be moved.")
    week = workout.week
    if not week.starts_on <= day < week.starts_on + timedelta(days=7):
        raise DomainError("Choose a day in the same week.")
    if day < ctx.today:
        raise DomainError("Choose today or a later day.")
    if any(w.scheduled_on == day and w.id != workout.id for w in week.workouts):
        raise Conflict("There is already a workout on that day.")
    workout.scheduled_on = day
    db.commit()
    return detail(db, ctx, workout)


def list_exercises(
    db: Session, ctx: UserContext, q: str = "", pattern: str = "", available: bool | None = None
) -> list[ExerciseOut]:
    query = select(Exercise).order_by(Exercise.name)
    if pattern:
        query = query.where(Exercise.pattern == pattern)
    equipment = owned_equipment(ctx.profile)
    items, wanted = [], q.casefold()
    for exercise in db.scalars(query):
        names = (exercise.name, italian_exercise_name(exercise.key))
        if not any(wanted in name.casefold() for name in names):
            continue
        item = ExerciseOut.model_validate(exercise)
        item.available = is_available(exercise, equipment, ctx.policy)
        if available is None or item.available == available:
            items.append(item)
    return by_shown_name(items, lambda item: item.name)


def alternatives(db: Session, ctx: UserContext, exercise: Exercise) -> list[ExerciseOut]:
    library = db.scalars(select(Exercise).where(Exercise.pattern == exercise.pattern))
    options = candidates(library, exercise.pattern, owned_equipment(ctx.profile), ctx.policy)
    return [ExerciseOut.model_validate(e) for e in options if e.id != exercise.id]


def workout_alternatives(
    db: Session, ctx: UserContext, workout_id: uuid.UUID, item_id: uuid.UUID
) -> list[ExerciseOut]:
    workout = find(db, ctx, workout_id)
    present = {e.exercise_id for e in workout.exercises}
    options = alternatives(db, ctx, _find_item(workout, item_id).exercise)
    return [e for e in options if e.id not in present]


def _refit(ctx: UserContext, item: WorkoutExercise) -> None:
    """Sets the targets of a swapped exercise. A session in progress keeps its other targets."""
    workout = item.workout
    if workout.status == "planned":
        fit_session(ctx, workout.week, workout)
        return
    if item.exercise.pattern == "conditioning":
        return  # same block of time on another machine
    target = week_target(ctx, workout.week, item.exercise)
    item.target_sets, item.target_min = target.sets, target.minimum
    item.target_max, item.rest_seconds = target.maximum, target.rest_seconds


def replace_exercise(
    db: Session,
    ctx: UserContext,
    workout_id: uuid.UUID,
    item_id: uuid.UUID,
    data: ReplaceExerciseInput,
) -> WorkoutOut:
    workout = find(db, ctx, workout_id)
    item = _find_item(workout, item_id)
    if item.sets:
        raise Conflict("Remove the logged sets before you swap this exercise.")
    if data.exercise_id not in {e.id for e in workout_alternatives(db, ctx, workout_id, item_id)}:
        raise DomainError("That exercise isn't a suitable replacement here.")
    replacement = db.get(Exercise, data.exercise_id)
    old_id = item.exercise_id
    targets = [item]
    if data.apply_to == "remaining":
        targets += db.scalars(
            select(WorkoutExercise)
            .join(Workout)
            .join(ChallengeWeek)
            .join(Challenge)
            .where(
                Challenge.id == workout.week.challenge_id,
                Workout.status == "planned",
                Workout.scheduled_on >= workout.scheduled_on,
                Workout.id != workout.id,
                WorkoutExercise.exercise_id == old_id,
            )
        )
    for each in targets:
        if any(e.exercise_id == replacement.id for e in each.workout.exercises):
            continue
        each.exercise = replacement
        _refit(ctx, each)
    db.commit()
    return detail(db, ctx, workout)
