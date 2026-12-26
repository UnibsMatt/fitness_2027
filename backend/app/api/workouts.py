import uuid

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.schemas.training import (
    ExerciseOut,
    ReplaceExerciseInput,
    ScheduleInput,
    SetInput,
    WorkoutLogIO,
    WorkoutOut,
)
from app.services.training import workouts

router = APIRouter(prefix="/workouts", tags=["workouts"])


@router.get("/{workout_id}")
def read(workout_id: uuid.UUID, ctx: Context, db: Db) -> WorkoutOut:
    return workouts.detail(db, ctx, workouts.find(db, ctx, workout_id))


@router.post("/{workout_id}/start")
def start(workout_id: uuid.UUID, ctx: Context, db: Db) -> WorkoutOut:
    return workouts.start(db, ctx, workout_id)


@router.post("/{workout_id}/complete")
def complete(workout_id: uuid.UUID, body: WorkoutLogIO, ctx: Context, db: Db) -> WorkoutOut:
    return workouts.complete(db, ctx, workout_id, body)


@router.patch("/{workout_id}/schedule")
def reschedule(workout_id: uuid.UUID, body: ScheduleInput, ctx: Context, db: Db) -> WorkoutOut:
    return workouts.reschedule(db, ctx, workout_id, body.scheduled_on)


@router.put("/{workout_id}/exercises/{item_id}")
def replace_exercise(
    workout_id: uuid.UUID, item_id: uuid.UUID, body: ReplaceExerciseInput, ctx: Context, db: Db
) -> WorkoutOut:
    return workouts.replace_exercise(db, ctx, workout_id, item_id, body)


@router.get("/{workout_id}/exercises/{item_id}/alternatives")
def alternatives(
    workout_id: uuid.UUID, item_id: uuid.UUID, ctx: Context, db: Db
) -> list[ExerciseOut]:
    return workouts.workout_alternatives(db, ctx, workout_id, item_id)


@router.put("/{workout_id}/exercises/{item_id}/sets/{number}")
def log_set(
    workout_id: uuid.UUID, item_id: uuid.UUID, number: int, body: SetInput, ctx: Context, db: Db
) -> WorkoutOut:
    return workouts.log_set(db, ctx, workout_id, item_id, number, body)


@router.delete("/{workout_id}/exercises/{item_id}/sets/{number}")
def delete_set(
    workout_id: uuid.UUID, item_id: uuid.UUID, number: int, ctx: Context, db: Db
) -> WorkoutOut:
    return workouts.delete_set(db, ctx, workout_id, item_id, number)
