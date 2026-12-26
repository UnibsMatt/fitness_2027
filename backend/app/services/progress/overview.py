import uuid
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import exercise_name
from app.core.errors import NotFound
from app.models import Challenge, Exercise, ProgressLog, RecoveryLog, Workout
from app.repositories import workouts as repo
from app.schemas.tracking import (
    BodyPoint,
    ExerciseHistoryOut,
    ExerciseRef,
    ExerciseSession,
    Habit,
    PersonalRecord,
    ProgressOverviewOut,
    ProgressWeek,
    RecoveryPoint,
)
from app.schemas.training import ExerciseOut
from app.services.challenge.plans import current_challenge
from app.services.nutrition import presenter as meals

HABIT_DAYS = 28
WATER_GOAL_ML = 1500
RECOVERY_DAYS = 140


def _weeks(
    db: Session, ctx: UserContext, challenge: Challenge | None, workouts: list[Workout]
) -> list[ProgressWeek]:
    if not challenge:
        return []
    result = []
    for week in challenge.weeks:
        mine = [w for w in workouts if w.week_id == week.id]
        done = [w for w in mine if w.status == "completed"]
        end = min(week.starts_on + timedelta(days=6), ctx.today)
        started = week.starts_on <= ctx.today
        result.append(
            ProgressWeek(
                number=week.number,
                phase=week.phase,
                planned=len(mine),
                completed=len(done),
                volume_kg=round(sum(repo.workout_volume(w) for w in done), 1),
                meal_adherence=meals.adherence(db, ctx.user.id, week.starts_on, end)
                if started
                else None,
            )
        )
    return result


def _streak(weeks: list[ProgressWeek], current: int) -> int:
    """Consecutive weeks with at least 75% of sessions done. The current week can only add."""
    streak = 0
    for week in reversed(weeks[:current]):
        if week.planned and week.completed / week.planned >= 0.75:
            streak += 1
        elif week.number != current and week.planned:
            break
    return streak


def _habits(db: Session, ctx: UserContext, workouts: list[Workout]) -> list[Habit]:
    joined = ctx.user.created_at.date()
    start = max(ctx.today - timedelta(days=HABIT_DAYS - 1), joined)
    days = max(1, (ctx.today - start).days + 1)
    due = [
        w for w in workouts
        if start <= w.scheduled_on < ctx.today
        or (w.scheduled_on == ctx.today and w.status == "completed")
    ]  # fmt: skip
    water = db.scalars(
        select(ProgressLog.day).where(
            ProgressLog.user_id == ctx.user.id,
            ProgressLog.day >= start,
            ProgressLog.water_ml >= WATER_GOAL_ML,
        )
    ).all()
    sleep = db.scalars(
        select(RecoveryLog.day).where(
            RecoveryLog.user_id == ctx.user.id,
            RecoveryLog.day >= start,
            RecoveryLog.sleep_hours.is_not(None),
        )
    ).all()
    done = sum(w.status == "completed" for w in due)
    adherence = meals.adherence(db, ctx.user.id, start, ctx.today)
    return [
        Habit(key="workouts", label="Workouts done", rate=done / len(due) if due else 0),
        Habit(key="meals", label="Planned meals eaten", rate=adherence or 0),
        Habit(key="water", label="Days with 1.5 litres of water", rate=min(1, len(water) / days)),
        Habit(key="sleep_log", label="Days with sleep logged", rate=min(1, len(sleep) / days)),
    ]


def _records(db: Session, ctx: UserContext) -> tuple[list[PersonalRecord], list[ExerciseRef]]:
    best: dict[uuid.UUID, PersonalRecord] = {}
    for item in repo.performed(db, ctx.user.id):
        top = repo.best_set(item)
        known = best.get(item.exercise_id)
        score = (top.weight_kg or 0, top.amount)
        if known and score <= (known.best_weight_kg or 0, known.best_amount):
            continue
        best[item.exercise_id] = PersonalRecord(
            exercise_id=item.exercise_id,
            exercise=exercise_name(item.exercise),
            best_weight_kg=top.weight_kg,
            best_amount=top.amount,
            unit=item.exercise.unit,
            date=item.workout.scheduled_on,
        )
    records = sorted(best.values(), key=lambda r: r.date, reverse=True)
    refs = sorted((ExerciseRef(id=r.exercise_id, name=r.exercise) for r in records),
                  key=lambda r: r.name)  # fmt: skip
    return records, refs


def _body(db: Session, ctx: UserContext) -> list[BodyPoint]:
    if not ctx.policy.allow_body_metrics:
        return []
    rows = db.scalars(
        select(ProgressLog)
        .where(
            ProgressLog.user_id == ctx.user.id,
            ProgressLog.weight_kg.is_not(None) | ProgressLog.waist_cm.is_not(None),
        )
        .order_by(ProgressLog.day)
    )
    return [BodyPoint(date=r.day, weight_kg=r.weight_kg, waist_cm=r.waist_cm) for r in rows]


def overview(db: Session, ctx: UserContext) -> ProgressOverviewOut:
    challenge = current_challenge(db, ctx.user.id)
    workouts = repo.in_challenge(db, challenge.id) if challenge else []
    weeks = _weeks(db, ctx, challenge, workouts)
    current = max(0, (ctx.today - challenge.start_date).days // 7 + 1) if challenge else 0
    recovery = db.scalars(
        select(RecoveryLog)
        .where(
            RecoveryLog.user_id == ctx.user.id,
            RecoveryLog.day > ctx.today - timedelta(days=RECOVERY_DAYS),
        )
        .order_by(RecoveryLog.day)
    )
    records, exercises = _records(db, ctx)
    return ProgressOverviewOut(
        weeks=weeks,
        recovery=[
            RecoveryPoint(
                date=r.day, sleep_hours=r.sleep_hours, energy=r.energy, recovery=r.recovery
            )
            for r in recovery
        ],
        habits=_habits(db, ctx, workouts),
        records=records,
        exercises=exercises,
        body=_body(db, ctx),
        streak_weeks=_streak(weeks, min(current, len(weeks))),
    )


def exercise_history(db: Session, ctx: UserContext, exercise_id: uuid.UUID) -> ExerciseHistoryOut:
    exercise = db.get(Exercise, exercise_id)
    if not exercise:
        raise NotFound("Exercise not found.")
    sessions = []
    for item in repo.performed(db, ctx.user.id, exercise_id):
        top = repo.best_set(item)
        sessions.append(
            ExerciseSession(
                date=item.workout.scheduled_on,
                week_number=item.workout.week.number,
                best_weight_kg=top.weight_kg,
                best_amount=top.amount,
                volume_kg=round(repo.volume_kg(item.sets, exercise), 1),
            )
        )
    return ExerciseHistoryOut(exercise=ExerciseOut.model_validate(exercise), sessions=sessions)
