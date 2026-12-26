import uuid

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, selectinload

from app.models import FavoriteRecipe, Recipe, RecipeIngredient

WITH_FOODS = selectinload(Recipe.ingredients).selectinload(RecipeIngredient.food)


def every(db: Session) -> list[Recipe]:
    return list(db.scalars(select(Recipe).options(WITH_FOODS).order_by(Recipe.title, Recipe.key)))


def get(db: Session, recipe_id: uuid.UUID) -> Recipe | None:
    return db.scalar(select(Recipe).options(WITH_FOODS).where(Recipe.id == recipe_id))


def by_keys(db: Session, keys: list[str]) -> dict[str, Recipe]:
    found = db.scalars(select(Recipe).options(WITH_FOODS).where(Recipe.key.in_(keys)))
    return {recipe.key: recipe for recipe in found}


def favorite_ids(db: Session, user_id: uuid.UUID) -> set[uuid.UUID]:
    query = select(FavoriteRecipe.recipe_id).where(FavoriteRecipe.user_id == user_id)
    return set(db.scalars(query))


def add_favorite(db: Session, user_id: uuid.UUID, recipe_id: uuid.UUID) -> None:
    row = insert(FavoriteRecipe).values(id=uuid.uuid4(), user_id=user_id, recipe_id=recipe_id)
    db.execute(row.on_conflict_do_nothing())


def remove_favorite(db: Session, user_id: uuid.UUID, recipe_id: uuid.UUID) -> None:
    db.execute(
        delete(FavoriteRecipe).where(
            FavoriteRecipe.user_id == user_id, FavoriteRecipe.recipe_id == recipe_id
        )
    )
