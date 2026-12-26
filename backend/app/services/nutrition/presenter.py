"""Turns stored meals, recipes and foods into API shapes for one user."""

import uuid
from collections import defaultdict
from collections.abc import Iterable
from datetime import date, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import DEFAULT_TIMEZONE
from app.core.content import by_shown_name, food_name, food_names, recipe_text, recipe_title
from app.core.i18n import tr
from app.models import Food, Meal, MealPlan, Recipe, UserProfile
from app.repositories import meal_plans, recipes
from app.schemas.nutrition import (
    ColorShare,
    FoodOut,
    IngredientOut,
    MealDetail,
    MealOut,
    MealPlanDayOut,
    MealPlanOut,
    NutritionOut,
    RecipeOut,
    RecipeSummary,
    Substitute,
)
from app.services.nutrition import nutrition, timing
from app.services.nutrition.exclusions import Exclusions
from app.services.nutrition.rules import exclusions_for

UNKNOWN_COLOR = "#9a9a90"
SLOT_NAMES = {
    "breakfast": "breakfast", "morning_snack": "morning snack", "lunch": "lunch",
    "afternoon_snack": "afternoon snack", "dinner": "dinner",
}  # fmt: skip
# Where to look when a food's own group holds nothing the user may eat.
RELATED_GROUPS = {
    "lean_meat": ("white_fish", "egg", "plant_protein"),
    "red_meat": ("lean_meat", "plant_protein"),
    "white_fish": ("oily_fish", "lean_meat", "plant_protein"),
    "oily_fish": ("white_fish", "lean_meat", "plant_protein"),
    "canned_fish": ("oily_fish", "legume", "plant_protein"),
    "shellfish": ("white_fish", "lean_meat", "plant_protein"),
    "egg": ("plant_protein",),
    "soft_cheese": ("plant_protein", "avocado"),
    "hard_cheese": ("seeds", "nuts"),
    "nuts": ("seeds",),
}
MAX_SUBSTITUTES = 6


def total_minutes(recipe: Recipe) -> int | None:
    if recipe.prep_minutes is None and recipe.cook_minutes is None:
        return None
    return (recipe.prep_minutes or 0) + (recipe.cook_minutes or 0)


def _colors(ingredients: Iterable) -> list[ColorShare]:
    weights: dict[str, float] = defaultdict(float)
    for item in ingredients:
        if item.food:
            weights[item.food.color] += item.grams or 20
    top = sorted(weights.items(), key=lambda pair: -pair[1])[:6]
    whole = sum(weight for _, weight in top)
    return [ColorShare(color=color, share=round(weight / whole, 3)) for color, weight in top]


def ingredient(item) -> IngredientOut:
    food: Food | None = item.food
    return IngredientOut(
        id=item.id,
        food_id=item.food_id,
        name=food_name(food) if food else item.label,
        grams=None if item.grams is None else round(item.grams, 1),
        measure=tr(item.measure),
        unit_name=food.unit_name if food else None,
        unit_grams=food.unit_grams if food else None,
        color=food.color if food else UNKNOWN_COLOR,
        category=food.category if food else "other",
        allergens=food.allergens if food else [],
    )


class View:
    """Holds the user's rules and favourites so each response reads them once."""

    def __init__(self, db: Session, ctx: UserContext, exclusions: Exclusions | None = None):
        self.exclusions = exclusions or exclusions_for(db, ctx)
        self.favorites = recipes.favorite_ids(db, ctx.user.id)
        self.show_energy = ctx.policy.show_energy
        self._summaries: dict[uuid.UUID, RecipeSummary] = {}
        self._names = food_names(self.exclusions.catalogue.values())

    def reasons(self, found: list[str]) -> list[str]:
        """Exclusion reasons as shown. The rules themselves only ever see English."""
        return [tr(reason, names=self._names) for reason in found]

    def food(self, food: Food) -> FoodOut:
        columns = {
            name: getattr(food, name) for name in FoodOut.model_fields if hasattr(food, name)
        }
        return FoodOut(
            **columns | {"name": food_name(food)},
            per_100g=nutrition.per_100g(food.nutrients, self.show_energy),
            blocked_by=self.reasons(self.exclusions.food(food)),
        )

    def recipe_summary(self, recipe: Recipe) -> RecipeSummary:
        if recipe.id not in self._summaries:
            self._summaries[recipe.id] = RecipeSummary(
                id=recipe.id,
                title=recipe_title(recipe),
                title_it=recipe.title_it,
                slots=recipe.slots,
                total_minutes=total_minutes(recipe),
                cost=recipe.cost,
                tags=recipe.tags,
                image_url=recipe.image_url,
                colors=_colors(recipe.ingredients),
                source=recipe.source,
                nutrition=nutrition.of_ingredients(recipe.ingredients, self.show_energy),
                favorite=recipe.id in self.favorites,
                blocked_by=self.reasons(self.exclusions.recipe(recipe)),
            )
        return self._summaries[recipe.id]

    def recipe(self, recipe: Recipe) -> RecipeOut:
        text = recipe_text(recipe)
        return RecipeOut(
            **self.recipe_summary(recipe).model_dump(),
            prep_minutes=recipe.prep_minutes,
            cook_minutes=recipe.cook_minutes,
            steps=text["steps"],
            ingredients=[ingredient(item) for item in recipe.ingredients],
            source_url=recipe.source_url,
            make_ahead=text["make_ahead"],
            fridge_days=recipe.fridge_days,
            freezable=recipe.freezable,
            fresh_note=text["fresh_note"],
            substitutes=self.substitutes(recipe.ingredients),
        )

    def substitutes(self, items: Iterable) -> dict[str, list[Substitute]]:
        groups: dict[str, list[Food]] = defaultdict(list)
        for food in self.exclusions.catalogue.values():
            if food.owner_id is None and food.sub_group and not self.exclusions.food(food):
                groups[food.sub_group].append(food)
        found = {}
        for item in items:
            if item.food is None:
                continue
            for group in (item.food.sub_group, *RELATED_GROUPS.get(item.food.sub_group, ())):
                options = [food for food in groups.get(group, []) if food.id != item.food_id]
                if options:
                    found[str(item.id)] = [
                        Substitute(food_id=food.id, name=food_name(food))
                        for food in by_shown_name(options[:MAX_SUBSTITUTES], food_name)
                    ]
                    break
        return found

    def meal(self, meal: Meal, day: date) -> MealOut:
        return MealOut(
            id=meal.id,
            slot=meal.slot,
            date=day,
            completed=meal.completed,
            customized=meal.customized,
            recipe=self.recipe_summary(meal.recipe) if meal.recipe else None,
            ingredients=[ingredient(item) for item in meal.ingredients],
            nutrition=nutrition.of_ingredients(meal.ingredients, self.show_energy),
        )

    def meal_detail(self, meal: Meal, day: date) -> MealDetail:
        full = self.recipe(meal.recipe) if meal.recipe else None
        if full:
            # Edits address the meal's own ingredients, so offer substitutes under those ids too.
            full.substitutes |= self.substitutes(meal.ingredients)
        return MealDetail(**self.meal(meal, day).model_dump(), full_recipe=full)

    def plan(self, plan: MealPlan, training: set[date], ctx: UserContext) -> MealPlanOut:
        days = []
        for day in plan.days:
            meals = [self.meal(meal, day.day) for meal in day.meals]
            days.append(
                MealPlanDayOut(
                    date=day.day,
                    is_training_day=day.day in training,
                    meals=meals,
                    nutrition=nutrition.total((m.nutrition for m in meals), self.show_energy),
                )
            )
        return MealPlanOut(
            id=plan.id,
            week_start=plan.week_start,
            servings=plan.servings,
            days=days,
            notes=self._notes(plan, ctx),
        )

    def _notes(self, plan: MealPlan, ctx: UserContext) -> list[str]:
        notes = []
        empty: dict[str, list[str]] = defaultdict(list)
        slow = []
        for day in plan.days:
            for meal in day.meals:
                if meal.recipe is None:
                    empty[meal.slot].append(f"{day.day:%A}")
                elif not timing.fits(meal.recipe, day.day, plan.week_start, ctx.profile):
                    slow.append(f"{recipe_title(meal.recipe)} ({tr(f'{day.day:%A}')})")
        for slot, names in empty.items():
            notes.append(
                f"No recipe we have fits your food rules for {SLOT_NAMES[slot]} on "
                f"{', '.join(names)}, so we left it open. Pick something you know is safe."
            )
        if slow:
            notes.append(
                f"These take longer than your {ctx.profile.max_prep_minutes} minutes, because "
                f"nothing quicker fits your rules: {', '.join(slow)}."
            )
        for term in self.exclusions.unknown_terms():
            notes.append(
                f'We don\'t recognise "{term}" from your exclusions. Check the spelling, or look '
                "over the ingredients yourself."
            )
        if self.exclusions.rules.allergies:
            notes.append(
                "Recipes leave out your allergens, but brands differ. Always read the label, "
                "including the “may contain” line."
            )
        return notes


def plan_out(db: Session, ctx: UserContext, plan: MealPlan) -> MealPlanOut:
    end = plan.week_start + timedelta(days=6)
    training = meal_plans.training_days(db, ctx.user.id, plan.week_start, end)
    return View(db, ctx).plan(plan, training, ctx)


def meals_for_day(
    db: Session, ctx: UserContext, day: date
) -> tuple[list[MealOut], NutritionOut | None]:
    planned = meal_plans.day(db, ctx.user.id, day)
    if planned is None:
        return [], None
    view = View(db, ctx)
    meals = [view.meal(meal, day) for meal in planned.meals]
    return meals, nutrition.total((meal.nutrition for meal in meals), view.show_energy)


def first_active_day(plan: MealPlan, timezone: str | None) -> date:
    """A plan made midweek only counts from the day it was made."""
    made = plan.created_at.astimezone(ZoneInfo(timezone or DEFAULT_TIMEZONE)).date()
    return (
        made if plan.week_start < made <= plan.week_start + timedelta(days=6) else plan.week_start
    )


def adherence(db: Session, user_id: uuid.UUID, start: date, end: date) -> float | None:
    """Completed over planned meals, both ends included; None when nothing was planned."""
    profile = db.query(UserProfile).filter_by(user_id=user_id).first()
    timezone = profile.timezone if profile else None
    ticks = [
        completed
        for plan, day, completed in meal_plans.meal_ticks(db, user_id, start, end)
        if completed or day >= first_active_day(plan, timezone)
    ]
    return round(sum(ticks) / len(ticks), 3) if ticks else None
