import uuid
from collections.abc import Iterable
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import Exercise, Workout, WorkoutExercise, WorkoutSet

LOADED = (
    joinedload(Workout.week),
    joinedload(Workout.log),
    selectinload(Workout.exercises).joinedload(WorkoutExercise.exercise),
    selectinload(Workout.exercises).selectinload(WorkoutExercise.sets),
)


def get(db: Session, user_id: uuid.UUID, workout_id: uuid.UUID) -> Workout | None:
    return db.scalar(
        select(Workout).where(Workout.id == workout_id, Workout.user_id == user_id).options(*LOADED)
    )


def between(db: Session, user_id: uuid.UUID, start: date, end: date) -> list[Workout]:
    return list(
        db.scalars(
            select(Workout)
            .where(Workout.user_id == user_id, Workout.scheduled_on.between(start, end))
            .options(*LOADED)
            .order_by(Workout.scheduled_on)
        ).unique()
    )


def in_challenge(db: Session, challenge_id: uuid.UUID) -> list[Workout]:
    return list(
        db.scalars(
            select(Workout)
            .where(Workout.week.has(challenge_id=challenge_id))
            .options(*LOADED)
            .order_by(Workout.scheduled_on)
        ).unique()
    )


def last_performances(
    db: Session, user_id: uuid.UUID, exercise_ids: Iterable[uuid.UUID], before: Workout
) -> dict[uuid.UUID, WorkoutExercise]:
    """The most recent completed session of each exercise before the given workout."""
    ranked = (
        select(
            WorkoutExercise.id,
            func.row_number()
            .over(partition_by=WorkoutExercise.exercise_id, order_by=Workout.scheduled_on.desc())
            .label("rank"),
        )
        .join(Workout)
        .where(
            Workout.user_id == user_id,
            Workout.status == "completed",
            Workout.id != before.id,
            Workout.scheduled_on < before.scheduled_on,
            WorkoutExercise.exercise_id.in_(list(exercise_ids)),
            WorkoutExercise.sets.any(),
        )
        .subquery()
    )
    rows = db.scalars(
        select(WorkoutExercise)
        .join(ranked, ranked.c.id == WorkoutExercise.id)
        .where(ranked.c.rank == 1)
        .options(
            selectinload(WorkoutExercise.sets),
            joinedload(WorkoutExercise.workout).joinedload(Workout.log),
        )
    )
    return {row.exercise_id: row for row in rows}


def performed(
    db: Session, user_id: uuid.UUID, exercise_id: uuid.UUID | None = None
) -> list[WorkoutExercise]:
    """Every exercise with logged sets in completed workouts, oldest first."""
    query = (
        select(WorkoutExercise)
        .join(Workout)
        .where(
            Workout.user_id == user_id, Workout.status == "completed", WorkoutExercise.sets.any()
        )
        .options(
            selectinload(WorkoutExercise.sets),
            joinedload(WorkoutExercise.exercise),
            joinedload(WorkoutExercise.workout).joinedload(Workout.week),
        )
        .order_by(Workout.scheduled_on)
    )
    if exercise_id:
        query = query.where(WorkoutExercise.exercise_id == exercise_id)
    return list(db.scalars(query))


def volume_kg(sets: Iterable[WorkoutSet], exercise: Exercise) -> float:
    if exercise.unit != "reps":
        return 0.0
    return sum(s.amount * (s.weight_kg or 0) for s in sets)


def workout_volume(workout: Workout) -> float:
    return sum(volume_kg(item.sets, item.exercise) for item in workout.exercises)


def best_set(item: WorkoutExercise) -> WorkoutSet:
    return max(item.sets, key=lambda s: (s.weight_kg or 0, s.amount))
