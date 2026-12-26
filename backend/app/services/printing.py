"""Whole weeks in one response, for the pages that are printed or saved as PDF."""

from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.core.errors import NotFound
from app.models import Recipe
from app.repositories import workouts as workout_repo
from app.schemas.nutrition import RecipesPrintWeek
from app.schemas.training import TrainingPrintWeek
from app.services.challenge.plans import current_challenge
from app.services.challenge.presenter import week_out
from app.services.nutrition import planner
from app.services.nutrition.presenter import View, plan_out
from app.services.training import workouts


def training_weeks(
    db: Session, ctx: UserContext, first: int, count: int
) -> list[TrainingPrintWeek]:
    challenge = current_challenge(db, ctx.user.id)
    if not challenge:
        raise NotFound("You don't have a challenge to print yet.")
    planned = workout_repo.in_challenge(db, challenge.id)
    return [
        TrainingPrintWeek(
            week=week_out(week, ctx.today),
            workouts=[workouts.detail(db, ctx, w) for w in planned if w.week_id == week.id],
        )
        for week in challenge.weeks
        if first <= week.number < first + count
    ]


def recipe_weeks(db: Session, ctx: UserContext, start: date, count: int) -> list[RecipesPrintWeek]:
    """Plans the weeks that have no meals yet. Food the current rules forbid is never printed."""
    weeks = []
    for number in range(count):
        plan = planner.request_plan(db, ctx, monday_of(start) + timedelta(weeks=number), False)
        view = View(db, ctx)
        out = plan_out(db, ctx, plan)
        recipes: dict[object, Recipe] = {}
        for day, day_out in zip(plan.days, out.days, strict=True):
            for meal, meal_out in zip(day.meals, day_out.meals, strict=True):
                if meal.recipe is None:
                    continue
                # Past and finished meals keep their recipe when the rules change later on.
                if view.exclusions.ingredients(meal.ingredients):
                    meal_out.recipe, meal_out.ingredients = None, []
                else:
                    recipes[meal.recipe.id] = meal.recipe
        weeks.append(RecipesPrintWeek(plan=out, recipes=[view.recipe(r) for r in recipes.values()]))
    return weeks
