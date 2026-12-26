from datetime import date

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.core.errors import DomainError
from app.repositories import workouts as repo
from app.schemas.training import WorkoutSummaryOut
from app.services.challenge.plans import current_challenge
from app.services.training import workouts

router = APIRouter(prefix="/training", tags=["training"])
MAX_DAYS = 200


@router.get("/calendar")
def calendar(start: date, end: date, ctx: Context, db: Db) -> list[WorkoutSummaryOut]:
    if not 0 <= (end - start).days <= MAX_DAYS:
        raise DomainError(f"Choose a range of up to {MAX_DAYS} days.")
    challenge = current_challenge(db, ctx.user.id)
    return [
        workouts.summary(w, ctx.today)
        for w in repo.between(db, ctx.user.id, start, end)
        if w.status == "completed" or (challenge and w.week.challenge_id == challenge.id)
    ]
