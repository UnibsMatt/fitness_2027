import uuid
from datetime import date

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.core.clock import monday_of
from app.repositories import meal_plans
from app.schemas.nutrition import (
    CheckInput,
    MealDetail,
    MealIngredientInput,
    MealInput,
    MealOut,
    MealPlanInput,
    MealPlanOut,
    MealRecipeInput,
    PrepPlanOut,
    PrintInput,
    RecipesPrintWeek,
)
from app.services import printing
from app.services.nutrition import meals, planner, prep
from app.services.nutrition.presenter import plan_out

router = APIRouter(prefix="/meal-plans", tags=["meal plans"])


@router.get("")
def read(week: date, ctx: Context, db: Db) -> MealPlanOut | None:
    plan = meal_plans.plan(db, ctx.user.id, monday_of(week))
    return plan_out(db, ctx, plan) if plan else None


@router.post("", status_code=201)
def create(body: MealPlanInput, ctx: Context, db: Db) -> MealPlanOut:
    return plan_out(db, ctx, planner.request_plan(db, ctx, body.week, body.regenerate))


@router.post("/print")
def print_weeks(body: PrintInput, ctx: Context, db: Db) -> list[RecipesPrintWeek]:
    return printing.recipe_weeks(db, ctx, body.week, body.weeks)


@router.get("/prep")
def read_prep(week: date, ctx: Context, db: Db) -> PrepPlanOut | None:
    return prep.read(db, ctx, week)


@router.patch("/prep/tasks/{task_id}")
def check_task(task_id: uuid.UUID, body: CheckInput, ctx: Context, db: Db) -> PrepPlanOut:
    return prep.check_task(db, ctx, task_id, body.checked)


@router.get("/meals/{meal_id}")
def read_meal(meal_id: uuid.UUID, ctx: Context, db: Db) -> MealDetail:
    return meals.read(db, ctx, meal_id)


@router.patch("/meals/{meal_id}")
def set_completed(meal_id: uuid.UUID, body: MealInput, ctx: Context, db: Db) -> MealOut:
    return meals.set_completed(db, ctx, meal_id, body.completed)


@router.put("/meals/{meal_id}/recipe")
def replace_recipe(meal_id: uuid.UUID, body: MealRecipeInput, ctx: Context, db: Db) -> MealOut:
    return meals.replace_recipe(db, ctx, meal_id, body.recipe_id)


@router.put("/meals/{meal_id}/ingredients/{ingredient_id}")
def update_ingredient(
    meal_id: uuid.UUID, ingredient_id: uuid.UUID, body: MealIngredientInput, ctx: Context, db: Db
) -> MealOut:
    return meals.update_ingredient(db, ctx, meal_id, ingredient_id, body)
