import uuid

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.core.errors import NotFound
from app.models import Exercise
from app.schemas.training import ExerciseDetailOut, ExerciseOut
from app.services.training import workouts
from app.services.training.selection import is_available, owned_equipment

router = APIRouter(prefix="/exercises", tags=["exercises"])


@router.get("")
def search(
    ctx: Context, db: Db, q: str = "", pattern: str = "", available: bool | None = None
) -> list[ExerciseOut]:
    return workouts.list_exercises(db, ctx, q, pattern, available)


@router.get("/{exercise_id}")
def read(exercise_id: uuid.UUID, ctx: Context, db: Db) -> ExerciseDetailOut:
    exercise = db.get(Exercise, exercise_id)
    if not exercise:
        raise NotFound("Exercise not found.")
    base = ExerciseOut.model_validate(exercise).model_dump()
    base["available"] = is_available(exercise, owned_equipment(ctx.profile), ctx.policy)
    return ExerciseDetailOut(**base, alternatives=workouts.alternatives(db, ctx, exercise))
