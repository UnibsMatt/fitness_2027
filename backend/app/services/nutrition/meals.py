"""Changes to a single planned meal."""

import uuid
from datetime import date

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import food_name, food_names
from app.core.errors import Conflict, DomainError, NotFound
from app.core.i18n import tr
from app.models import Meal, Recipe
from app.repositories import meal_plans, recipes
from app.schemas.nutrition import MealDetail, MealIngredientInput, MealOut
from app.services.nutrition import planner
from app.services.nutrition.exclusions import Exclusions
from app.services.nutrition.presenter import View
from app.services.nutrition.rules import exclusions_for


def _meal(db: Session, ctx: UserContext, meal_id: uuid.UUID) -> Meal:
    meal = meal_plans.meal(db, ctx.user.id, meal_id)
    if meal is None:
        raise NotFound("We couldn't find that meal.")
    return meal


def _editable(db: Session, ctx: UserContext, meal_id: uuid.UUID) -> Meal:
    meal_plans.lock_user(db, ctx.user.id)
    meal = _meal(db, ctx, meal_id)
    db.refresh(meal, ["completed"])
    if meal.completed:
        raise Conflict("You've already had this meal. Untick it to change it.")
    return meal


def read(db: Session, ctx: UserContext, meal_id: uuid.UUID) -> MealDetail:
    meal = _meal(db, ctx, meal_id)
    return View(db, ctx).meal_detail(meal, meal.day.day)


def set_completed(db: Session, ctx: UserContext, meal_id: uuid.UUID, completed: bool) -> MealOut:
    meal = _meal(db, ctx, meal_id)
    if completed and meal.recipe is None:
        raise DomainError("There is no meal planned here yet.")
    meal.completed = completed
    db.commit()
    return View(db, ctx).meal(meal, meal.day.day)


def _finish(db: Session, ctx: UserContext, meal: Meal, exclusions: Exclusions) -> MealOut:
    day: date = meal.day.day
    planner.sync(db, ctx, meal.day.plan, exclusions)
    db.commit()
    return View(db, ctx, exclusions).meal(meal, day)


def _because(reasons: list[str], exclusions: Exclusions) -> str:
    names = food_names(exclusions.catalogue.values())
    return "; ".join(tr(reason, names=names) for reason in reasons)


def _allowed(recipe: Recipe | None, exclusions: Exclusions) -> Recipe:
    if recipe is None:
        raise NotFound("We couldn't find that recipe.")
    reasons = exclusions.recipe(recipe)
    if reasons:
        because = _because(reasons[:3], exclusions)
        raise DomainError(f"This recipe doesn't fit your food rules. {because}.")
    return recipe


def replace_recipe(
    db: Session, ctx: UserContext, meal_id: uuid.UUID, recipe_id: uuid.UUID | None
) -> MealOut:
    meal = _editable(db, ctx, meal_id)
    exclusions = exclusions_for(db, ctx)
    if recipe_id is None:
        recipe = planner.another_recipe(db, ctx, meal.day.plan, meal, meal.day.day, exclusions)
        if recipe is None:
            raise DomainError("Nothing else fits your food rules for this meal.")
    else:
        recipe = _allowed(recipes.get(db, recipe_id), exclusions)
    planner.set_recipe(meal, recipe, ctx.profile.portion_scale)
    return _finish(db, ctx, meal, exclusions)


def update_ingredient(
    db: Session,
    ctx: UserContext,
    meal_id: uuid.UUID,
    ingredient_id: uuid.UUID,
    data: MealIngredientInput,
) -> MealOut:
    meal = _editable(db, ctx, meal_id)
    item = next((i for i in meal.ingredients if i.id == ingredient_id), None)
    if item is None:
        raise NotFound("We couldn't find that ingredient.")
    if data.food_id is None and data.grams is None:
        raise DomainError("Choose a different food or amount.")
    exclusions = exclusions_for(db, ctx)
    if data.food_id is not None and data.food_id != item.food_id:
        foods = {food.id: food for food in exclusions.catalogue.values()}
        food = foods.get(data.food_id)
        if food is None:
            raise NotFound("We couldn't find that food.")
        reasons = exclusions.food(food)
        if reasons:
            raise DomainError(
                f"{food_name(food)} doesn't fit your food rules. {_because(reasons, exclusions)}."
            )
        item.food, item.label, item.measure = food, "", ""
    elif reasons := exclusions.ingredients([item]):
        raise DomainError(
            f"Swap this ingredient for a safe one first. {_because(reasons, exclusions)}."
        )
    if data.grams is not None:
        item.grams, item.measure = data.grams, ""
    meal.customized = True
    db.flush()
    return _finish(db, ctx, meal, exclusions)
