import uuid
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models import (
    Meal,
    MealIngredient,
    MealPlan,
    MealPlanDay,
    PrepTask,
    Recipe,
    RecipeIngredient,
    ShoppingList,
    ShoppingListItem,
    User,
    Workout,
)

MEAL = (
    selectinload(Meal.ingredients).selectinload(MealIngredient.food),
    selectinload(Meal.recipe)
    .selectinload(Recipe.ingredients)
    .selectinload(RecipeIngredient.food),
)
DAYS = selectinload(MealPlan.days).selectinload(MealPlanDay.meals).options(*MEAL)


def lock_user(db: Session, user_id: uuid.UUID) -> None:
    """Serialises changes to one user's plans until the transaction ends."""
    db.execute(select(User.id).where(User.id == user_id).with_for_update(key_share=True))


def plan(db: Session, user_id: uuid.UUID, week_start: date) -> MealPlan | None:
    return db.scalar(
        select(MealPlan)
        .options(DAYS)
        .where(MealPlan.user_id == user_id, MealPlan.week_start == week_start)
        .execution_options(populate_existing=True)
    )


def plans_since(db: Session, user_id: uuid.UUID, week_start: date) -> list[MealPlan]:
    return list(
        db.scalars(
            select(MealPlan)
            .options(DAYS)
            .where(MealPlan.user_id == user_id, MealPlan.week_start >= week_start)
            .order_by(MealPlan.week_start)
            .execution_options(populate_existing=True)
        )
    )


def day(db: Session, user_id: uuid.UUID, on: date) -> MealPlanDay | None:
    return db.scalar(
        select(MealPlanDay)
        .join(MealPlan)
        .options(selectinload(MealPlanDay.meals).options(*MEAL))
        .where(MealPlan.user_id == user_id, MealPlanDay.day == on)
    )


def meal(db: Session, user_id: uuid.UUID, meal_id: uuid.UUID) -> Meal | None:
    return db.scalar(
        select(Meal)
        .options(*MEAL, joinedload(Meal.day).joinedload(MealPlanDay.plan))
        .where(Meal.user_id == user_id, Meal.id == meal_id)
    )


def recipes_eaten(
    db: Session, user_id: uuid.UUID, start: date, end: date
) -> list[tuple[date, uuid.UUID]]:
    rows = db.execute(
        select(MealPlanDay.day, Meal.recipe_id)
        .join(Meal, Meal.day_id == MealPlanDay.id)
        .where(Meal.user_id == user_id, MealPlanDay.day.between(start, end))
        .where(Meal.recipe_id.is_not(None))
    )
    return [(row.day, row.recipe_id) for row in rows]


def meal_ticks(
    db: Session, user_id: uuid.UUID, start: date, end: date
) -> list[tuple[MealPlan, date, bool]]:
    """(plan, day, completed) for every planned meal in the range."""
    rows = db.execute(
        select(MealPlan, MealPlanDay.day, Meal.completed)
        .join(MealPlanDay, MealPlanDay.plan_id == MealPlan.id)
        .join(Meal, Meal.day_id == MealPlanDay.id)
        .where(MealPlan.user_id == user_id, MealPlanDay.day.between(start, end))
        .where(Meal.recipe_id.is_not(None))
    )
    return [tuple(row) for row in rows]


def training_days(db: Session, user_id: uuid.UUID, start: date, end: date) -> set[date]:
    query = select(Workout.scheduled_on).where(
        Workout.user_id == user_id, Workout.scheduled_on.between(start, end)
    )
    return set(db.scalars(query))


def shopping_list(db: Session, user_id: uuid.UUID, week_start: date) -> ShoppingList | None:
    return db.scalar(
        select(ShoppingList)
        .join(MealPlan, MealPlan.id == ShoppingList.plan_id)
        .options(selectinload(ShoppingList.items).selectinload(ShoppingListItem.food))
        .where(ShoppingList.user_id == user_id, MealPlan.week_start == week_start)
    )


def shopping_item(db: Session, user_id: uuid.UUID, item_id: uuid.UUID) -> ShoppingListItem | None:
    return db.scalar(
        select(ShoppingListItem)
        .join(ShoppingList)
        .where(ShoppingList.user_id == user_id, ShoppingListItem.id == item_id)
    )


def prep_task(
    db: Session, user_id: uuid.UUID, task_id: uuid.UUID
) -> tuple[PrepTask, date] | None:
    row = db.execute(
        select(PrepTask, MealPlan.week_start)
        .join(MealPlan, MealPlan.id == PrepTask.plan_id)
        .where(MealPlan.user_id == user_id, PrepTask.id == task_id)
    ).first()
    return (row[0], row[1]) if row else None
