from fastapi import APIRouter

from app.api.deps import Context, Db
from app.schemas.training import ReviewInput, ReviewScreenOut, WeeklyReviewOut
from app.services.challenge import reviews
from app.services.challenge.plans import current_challenge

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.get("")
def list_reviews(ctx: Context, db: Db) -> list[WeeklyReviewOut]:
    return reviews.list_reviews(db, ctx.user.id, current_challenge(db, ctx.user.id))


@router.get("/{week_number}")
def read(week_number: int, ctx: Context, db: Db) -> ReviewScreenOut:
    return reviews.screen(db, ctx, week_number)


@router.put("/{week_number}")
def submit(week_number: int, body: ReviewInput, ctx: Context, db: Db) -> ReviewScreenOut:
    return reviews.submit(db, ctx, week_number, body)
