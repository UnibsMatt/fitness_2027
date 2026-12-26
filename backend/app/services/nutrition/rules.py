from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.models import FoodAllergy, FoodExclusion, UserProfile
from app.repositories import foods
from app.services.nutrition.exclusions import Exclusions, Rules


def exclusions_for(db: Session, ctx: UserContext) -> Exclusions:
    """Read fresh from the database every time, so a changed rule applies at once."""
    allergies = db.execute(
        select(FoodAllergy.allergen, FoodAllergy.kind)
        .where(FoodAllergy.user_id == ctx.user.id)
        .order_by(FoodAllergy.allergen)
    )
    terms = db.scalars(
        select(FoodExclusion.term)
        .where(FoodExclusion.user_id == ctx.user.id)
        .order_by(FoodExclusion.term)
    )
    rules = Rules(
        diet=db.scalar(select(UserProfile.diet).where(UserProfile.user_id == ctx.user.id)),
        allergies={row.allergen: row.kind for row in allergies},
        terms=tuple(terms),
    )
    return Exclusions(rules, {food.key: food for food in foods.visible(db, ctx.user.id)})
