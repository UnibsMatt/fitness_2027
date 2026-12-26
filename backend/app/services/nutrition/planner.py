"""Builds a week of meals: rules first, then variety, balance and taste.

There is no calorie target. Portions follow the recipe and the user's own portion size.
"""

import random
from collections import Counter
from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import date, timedelta
from functools import cached_property
from uuid import UUID

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.core.errors import DomainError
from app.models import Meal, MealIngredient, MealPlan, MealPlanDay, Recipe
from app.repositories import meal_plans, recipes
from app.services.nutrition import prep, shopping, timing
from app.services.nutrition.exclusions import Exclusions
from app.services.nutrition.rules import exclusions_for

SLOTS = {
    "breakfast": "breakfast", "morning_snack": "snack", "lunch": "lunch",
    "afternoon_snack": "snack", "dinner": "dinner",
}  # fmt: skip
MAIN_SLOTS = ("lunch", "dinner")
# Lunch and dinner come first because the weekly fish, legume and meat balance depends on them.
FILL_ORDER = ("lunch", "dinner", "breakfast", "morning_snack", "afternoon_snack")
FISH_MEALS, LEGUME_MEALS, RED_MEAT_MEALS = 2, 3, 2
RECENT_DAYS = 14
WEEKS_AHEAD = 8

Key = tuple[date, str]


@dataclass(frozen=True)
class Candidate:
    recipe: Recipe
    fish: bool
    legume: bool
    red_meat: bool
    starch: str
    pantry_share: float

    @property
    def id(self) -> UUID:
        return self.recipe.id


@dataclass
class Week:
    """What is already decided, so each choice can balance the rest."""

    start: date
    chosen: dict[Key, Recipe] = field(default_factory=dict)

    def uses(self, recipe_id: UUID) -> int:
        return sum(recipe.id == recipe_id for recipe in self.chosen.values())

    def on(self, day: date) -> set[UUID]:
        return {recipe.id for (when, _), recipe in self.chosen.items() if when == day}


class Chooser:
    def __init__(
        self, db: Session, ctx: UserContext, exclusions: Exclusions, week_start: date
    ):
        self.profile = ctx.profile
        self.exclusions = exclusions
        self.week_start = week_start
        self.favorites = recipes.favorite_ids(db, ctx.user.id)
        end = week_start + timedelta(days=6)
        self.training = meal_plans.training_days(db, ctx.user.id, week_start, end)
        before = week_start - timedelta(days=RECENT_DAYS)
        eaten = meal_plans.recipes_eaten(db, ctx.user.id, before, week_start - timedelta(days=1))
        self.recent = Counter(recipe_id for _, recipe_id in eaten)
        self.day_before = {r for day, r in eaten if day == week_start - timedelta(days=1)}
        self.replaced: set[UUID] = set()
        self.seed = f"{ctx.user.id}:{week_start}"
        self._db = db

    @cached_property
    def candidates(self) -> dict[UUID, Candidate]:
        return {
            recipe.id: self._candidate(recipe)
            for recipe in recipes.every(self._db)
            if self._usable(recipe) and not self.exclusions.recipe(recipe)
        }

    @staticmethod
    def _usable(recipe: Recipe) -> bool:
        """Imported recipes join automatic plans only when every ingredient is known and weighed."""
        return (
            recipe.fully_mapped
            and bool(recipe.ingredients)
            and all(item.food and item.grams for item in recipe.ingredients)
        )

    def _candidate(self, recipe: Recipe) -> Candidate:
        items = [item for item in recipe.ingredients if item.food]
        tags = {tag for item in items for tag in item.food.tags}
        starches = [i for i in items if i.food.category == "grains" or i.food.key == "potato"]
        starch = max(starches, key=lambda i: i.grams, default=None)
        pantry = set(self.profile.pantry)
        return Candidate(
            recipe=recipe,
            fish="fish" in tags,
            legume="legume" in recipe.tags,
            red_meat="red_meat" in tags,
            starch=starch.food.sub_group if starch else "",
            pantry_share=sum(i.food.key in pantry for i in items) / len(items),
        )

    def best(self, week: Week, day: date, slot: str, skip: Recipe | None = None) -> Recipe | None:
        ranked = self._ranked(week, day, slot)
        if skip is None:
            return ranked[0].recipe if ranked else None
        # "Another one" walks down the ranking, so asking again keeps showing new recipes.
        ids = [candidate.id for candidate in ranked]
        at = ids.index(skip.id) + 1 if skip.id in ids else 0
        others = [c for c in ranked[at:] + ranked[:at] if c.id != skip.id]
        return others[0].recipe if others else None

    def _ranked(self, week: Week, day: date, slot: str) -> list[Candidate]:
        kind = SLOTS[slot]
        pool = [c for c in self.candidates.values() if kind in c.recipe.slots]
        rng = random.Random(f"{self.seed}:{day}:{slot}")
        jitter = {c.id: rng.random() * 1.5 for c in sorted(pool, key=lambda c: c.recipe.key)}
        decided = [self.candidates.get(r.id) for (_, s), r in week.chosen.items() if s in MAIN_SLOTS]
        mains = [c for c in decided if c]

        def score(candidate: Candidate) -> tuple:
            points = jitter[candidate.id] + self._taste(week, candidate)
            points += self._balance(week, day, slot, candidate, mains)
            return (self._strain(week, day, slot, candidate, mains), -points, candidate.recipe.key)

        return sorted(pool, key=score)

    def _strain(self, week: Week, day: date, slot: str, c: Candidate, mains: list) -> int:
        """Which preferences a choice would break. Zero for most; higher only if nothing else fits."""
        yesterday, tomorrow = day - timedelta(days=1), day + timedelta(days=1)
        near = week.on(yesterday) | week.on(tomorrow)
        if day == week.start:
            near |= self.day_before
        uses = week.uses(c.id)
        limit = 2 if slot in MAIN_SLOTS else 3
        return (
            16 * (c.red_meat and sum(m.red_meat for m in mains) >= RED_MEAT_MEALS)
            + 8 * (c.id in week.on(day))
            + 4 * (not timing.fits(c.recipe, day, self.week_start, self.profile))
            + 2 * (c.id in near)
            + (uses >= limit)
        )

    def _taste(self, week: Week, c: Candidate) -> float:
        cost = c.recipe.cost
        points = 2.5 * (c.id in self.favorites) + 1.5 * c.pantry_share
        points -= 1.2 * min(self.recent[c.id], 3) + 2.5 * (c.id in self.replaced)
        points -= 1.5 * week.uses(c.id)
        if self.profile.budget == "low":
            points -= 1.5 * (cost - 1)
        elif self.profile.budget == "medium":
            points -= 1.0 * (cost == 3)
        return points

    def _balance(self, week: Week, day: date, slot: str, c: Candidate, mains: list) -> float:
        points = 0.0
        if day in self.training and slot != "dinner" and "carb_rich" in c.recipe.tags:
            points += 1.5
        if slot not in MAIN_SLOTS:
            return points + 0.4 * ("protein_rich" in c.recipe.tags)
        left = 14 - len(mains)
        for wanted, has, target in (
            (c.fish, sum(m.fish for m in mains), FISH_MEALS),
            (c.legume, sum(m.legume for m in mains), LEGUME_MEALS),
        ):
            missing = target - has
            if wanted and missing > 0:
                points += 20 if missing >= left - 2 else 1 + 6 * missing / left
            elif wanted and has >= target + 2:
                points -= 1
        other = week.chosen.get((day, "dinner" if slot == "lunch" else "lunch"))
        paired = self.candidates.get(other.id) if other else None
        if paired:
            points -= 1.2 * (paired.starch == c.starch) + 1.0 * (paired.fish and c.fish)
            if "protein_rich" in c.recipe.tags and "protein_rich" not in paired.recipe.tags:
                points += 1
        return points - 0.7 * c.red_meat


def _meals(plan: MealPlan) -> Iterator[tuple[date, Meal]]:
    for day in plan.days:
        for meal in day.meals:
            yield day.day, meal


def _week_of(plan: MealPlan, without: list[Meal] | None = None) -> Week:
    skipped = {id(meal) for meal in without or []}
    chosen = {
        (day, meal.slot): meal.recipe
        for day, meal in _meals(plan)
        if meal.recipe and id(meal) not in skipped
    }
    return Week(plan.week_start, chosen)


def set_recipe(meal: Meal, recipe: Recipe | None, portion_scale: float) -> None:
    """Copies the ingredients, so later edits never touch the shared recipe."""
    meal.recipe = recipe
    meal.customized = False
    meal.ingredients = [
        MealIngredient(
            position=item.position,
            food=item.food,
            label=item.label,
            measure=item.measure,
            grams=None if item.grams is None else round(item.grams * portion_scale, 1),
        )
        for item in (recipe.ingredients if recipe else [])
    ]


def _fill(plan: MealPlan, targets: list[tuple[date, Meal]], chooser: Chooser) -> None:
    week = _week_of(plan, without=[meal for _, meal in targets])
    targets = sorted(targets, key=lambda pair: (pair[0], FILL_ORDER.index(pair[1].slot)))
    for day, meal in targets:
        recipe = chooser.best(week, day, meal.slot)
        set_recipe(meal, recipe, chooser.profile.portion_scale)
        if recipe:
            week.chosen[day, meal.slot] = recipe


def sync(db: Session, ctx: UserContext, plan: MealPlan, exclusions: Exclusions) -> None:
    """Call after any change to a plan's meals."""
    db.flush()
    shopping.sync(db, ctx, plan, exclusions)
    prep.sync(db, ctx, plan)


def ensure_plan(
    db: Session, ctx: UserContext, week_start: date, regenerate: bool = False
) -> MealPlan:
    """Returns the week's plan, making it if needed. Regenerating keeps completed and past meals."""
    week_start = monday_of(week_start)
    plan = meal_plans.plan(db, ctx.user.id, week_start)
    if plan and not regenerate:
        return plan
    meal_plans.lock_user(db, ctx.user.id)
    plan = meal_plans.plan(db, ctx.user.id, week_start)
    if plan and not regenerate:
        return plan
    exclusions = exclusions_for(db, ctx)
    chooser = Chooser(db, ctx, exclusions, week_start)
    if plan is None:
        plan = MealPlan(user_id=ctx.user.id, week_start=week_start, servings=ctx.profile.servings)
        plan.days = [
            MealPlanDay(
                day=week_start + timedelta(days=n),
                meals=[
                    Meal(user_id=ctx.user.id, slot=slot, position=position)
                    for position, slot in enumerate(SLOTS)
                ],
            )
            for n in range(7)
        ]
        db.add(plan)
        db.flush()
        db.refresh(plan, ["created_at"])
        targets = list(_meals(plan))
    else:
        plan.servings = ctx.profile.servings
        targets = [(d, m) for d, m in _meals(plan) if d >= ctx.today and not m.completed]
        chooser.replaced = {meal.recipe.id for _, meal in targets if meal.recipe}
    _fill(plan, targets, chooser)
    sync(db, ctx, plan, exclusions)
    db.commit()
    return plan


def request_plan(db: Session, ctx: UserContext, week: date, regenerate: bool) -> MealPlan:
    week_start = monday_of(week)
    this_week = monday_of(ctx.today)
    if week_start < this_week:
        raise DomainError("That week is over. Plan this week or a later one.")
    if week_start > this_week + timedelta(weeks=WEEKS_AHEAD):
        raise DomainError(f"You can plan up to {WEEKS_AHEAD} weeks ahead.")
    return ensure_plan(db, ctx, week_start, regenerate)


def reconcile_exclusions(db: Session, ctx: UserContext) -> int:
    """Replaces upcoming meals that break the current rules. Returns how many changed."""
    meal_plans.lock_user(db, ctx.user.id)
    exclusions = exclusions_for(db, ctx)
    changed = 0
    for plan in meal_plans.plans_since(db, ctx.user.id, monday_of(ctx.today)):
        targets = [
            (day, meal)
            for day, meal in _meals(plan)
            if day >= ctx.today
            and not meal.completed
            and (meal.recipe is None or exclusions.ingredients(meal.ingredients))
        ]
        if targets:
            _fill(plan, targets, Chooser(db, ctx, exclusions, plan.week_start))
            changed += len(targets)
        sync(db, ctx, plan, exclusions)
    db.commit()
    return changed


def another_recipe(
    db: Session, ctx: UserContext, plan: MealPlan, meal: Meal, day: date, exclusions: Exclusions
) -> Recipe | None:
    chooser = Chooser(db, ctx, exclusions, plan.week_start)
    return chooser.best(_week_of(plan, without=[meal]), day, meal.slot, skip=meal.recipe)
