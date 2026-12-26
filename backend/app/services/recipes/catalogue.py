import uuid

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import by_shown_name
from app.core.errors import NotFound
from app.models import Recipe
from app.repositories import recipes
from app.schemas.nutrition import RecipeOut, RecipeSummary
from app.services.nutrition.lookup import matches
from app.services.nutrition.presenter import View, total_minutes
from app.services.recipes import discovery


def _names(recipe: Recipe) -> list[str]:
    names = [recipe.title, recipe.title_it]
    for item in recipe.ingredients:
        names += [item.food.name, item.food.name_it] if item.food else [item.label]
    return names


def search(
    db: Session,
    ctx: UserContext,
    query: str,
    slot: str | None,
    favorites: bool,
    max_minutes: int | None,
    include_blocked: bool,
) -> list[RecipeSummary]:
    view = View(db, ctx)
    found = []
    for recipe in recipes.every(db):
        minutes = total_minutes(recipe)
        if (
            (slot and slot not in recipe.slots)
            or (favorites and recipe.id not in view.favorites)
            or (max_minutes is not None and (minutes is None or minutes > max_minutes))
            or not matches(query, *_names(recipe))
        ):
            continue
        summary = view.recipe_summary(recipe)
        if include_blocked or not summary.blocked_by:
            found.append(summary)
    return by_shown_name(found, lambda summary: summary.title)


def _get(db: Session, recipe_id: uuid.UUID) -> Recipe:
    recipe = recipes.get(db, recipe_id)
    if recipe is None:
        raise NotFound("We couldn't find that recipe.")
    return recipe


def read(db: Session, ctx: UserContext, recipe_id: uuid.UUID) -> RecipeOut:
    return View(db, ctx).recipe(_get(db, recipe_id))


def set_favorite(db: Session, ctx: UserContext, recipe_id: uuid.UUID, favorite: bool) -> None:
    change = recipes.add_favorite if favorite else recipes.remove_favorite
    change(db, ctx.user.id, _get(db, recipe_id).id)
    db.commit()


def save_discovered(db: Session, ctx: UserContext, external_id: str) -> RecipeOut:
    return View(db, ctx).recipe(discovery.save(db, external_id))
