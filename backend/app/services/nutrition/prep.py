"""Sunday preparation: what to cook ahead, in which order, and how to keep it safe."""

import re
import uuid
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.core.content import by_shown_name, food_name, food_names, recipe_text, recipe_title
from app.core.errors import NotFound
from app.core.i18n import current_locale, tr, tr_sentences
from app.models import Meal, MealPlan, PrepTask, Recipe
from app.repositories import meal_plans
from app.schemas.nutrition import DailyMeal, DailyPrep, FreshFood, PrepPlanOut, PrepTaskOut
from app.services.nutrition import timing

HANDS_ON_LIMIT = 80  # minutes of active cooking before optional batches are left out
MAX_POTS = 3
COOL_WITHIN = 45  # food finished this long ago is stored before anything new starts
RICE_COOL_WITHIN = 20
COLD_PREP = re.compile(r"^(dice|cut|mix|fill|soak)\b", re.IGNORECASE)
DELICATE = {"herb", "berry", "leafy_veg", "salad_veg", "fruit", "avocado", "yogurt", "soft_cheese"}
RAW_PROTEIN = {
    "lean_meat": 2, "red_meat": 2, "white_fish": 1, "oily_fish": 1, "shellfish": 1,
}  # fmt: skip
TIPS = [
    "Keep the fridge at 4 °C or below.",
    "Cool cooked food in shallow boxes and chill it within 1 to 2 hours.",
    "Chill rice within 1 hour and eat it within 1 day.",
    "Label each box with what it is and its eat-by day.",
    "Freeze portions on prep day, not when they are about to run out.",
    "Reheat until steaming all the way through, and only once.",
    "Cook raw fish within 1 day of buying and raw meat within 2 days, or freeze it. Keep it on the "
    "lowest shelf, and use a separate board and knife.",
]  # fmt: skip


@dataclass
class Batch:
    recipe: Recipe
    fridge: list[tuple[date, Meal]] = field(default_factory=list)
    freezer: list[tuple[date, Meal]] = field(default_factory=list)
    required: bool = False

    @property
    def portions(self) -> list[tuple[date, Meal]]:
        return self.fridge + self.freezer

    @property
    def cold(self) -> bool:
        return not self.recipe.cook_minutes or bool(COLD_PREP.match(self.recipe.make_ahead or ""))

    @property
    def hands_on(self) -> int:
        return max(self.recipe.make_ahead_minutes or 5, 1)

    @property
    def elapsed(self) -> int:
        if self.cold:
            return self.hands_on
        return self.hands_on + max(0, (self.recipe.cook_minutes or 0) - self.hands_on // 2)

    @property
    def has_rice(self) -> bool:
        foods = [i.food for i in self.recipe.ingredients if i.food]
        rice = any(food.key in ("rice", "rice_brown") for food in foods)
        return rice and "rice" not in (self.recipe.fresh_note or "").lower()


@dataclass
class Task:
    key: str
    stage: str
    title: str
    detail: str
    storage: str
    start_minute: int
    minutes: int


def _days(days: list[date]) -> str:
    return ", ".join(f"{day:%a}" for day in sorted(set(days)))


def _weight(grams: float) -> str:
    return f"{grams / 1000:.1f} kg" if grams >= 1000 else f"{round(grams)} g"


def batches(plan: MealPlan, max_minutes: int) -> list[Batch]:
    """Recipes worth cooking on Sunday. Any that weekday evenings depend on always stay in."""
    found: dict[uuid.UUID, Batch] = {}
    for day in plan.days:
        for meal in day.meals:
            recipe = meal.recipe
            place = timing.storage(recipe, day.day, plan.week_start) if recipe else None
            if place is None:
                continue
            batch = found.setdefault(recipe.id, Batch(recipe))
            (batch.fridge if place == "fridge" else batch.freezer).append((day.day, meal))
            whole = (recipe.prep_minutes or 0) + (recipe.cook_minutes or 0)
            if day.day.weekday() < 5 and whole > max_minutes:
                batch.required = True

    def worth(batch: Batch) -> tuple:
        saved = len(batch.portions) * (batch.recipe.cook_minutes or 5)
        return (not batch.required, -saved, batch.recipe.key)

    kept, hands_on = [], 0
    for batch in sorted(found.values(), key=worth):
        if batch.required or hands_on + batch.hands_on <= HANDS_ON_LIMIT:
            kept.append(batch)
            hands_on += batch.hands_on
    return kept


def _quantities(batch: Batch, servings: int) -> str:
    grams: dict[str, float] = defaultdict(float)
    for _, meal in batch.portions:
        for item in meal.ingredients:
            name = item.food.name if item.food else item.label
            grams[name] += (item.grams or 0) * servings
    return ", ".join(f"{name} {_weight(g)}" if g else name for name, g in grams.items())


def _cook_task(batch: Batch, start: int, plan: MealPlan) -> Task:
    recipe, count = batch.recipe, len(batch.portions) * plan.servings
    detail = f"{recipe.title}: {count} portion{'s' if count != 1 else ''}"
    detail += f" for {_days([day for day, _ in batch.portions])}. "
    detail += f"Full amounts: {_quantities(batch, plan.servings)}."
    if recipe.fresh_note:
        detail += f" Keep back what you add later. {recipe.fresh_note}."
    storage = []
    if batch.fridge:
        last = plan.week_start - timedelta(days=1) + timedelta(days=recipe.fridge_days or 0)
        storage.append(f"Fridge ({_days([d for d, _ in batch.fridge])}): eat by {last:%A}.")
    if batch.freezer:
        storage.append(
            f"Freezer ({_days([d for d, _ in batch.freezer])}): thaw in the fridge overnight."
        )
    if batch.has_rice:
        storage.append("Contains rice: chill within 1 hour, or freeze straight away.")
    stage = "assemble" if batch.cold else "long_cook"
    if not batch.cold and (recipe.cook_minutes or 0) < 20:
        stage = "batch_cook"
    return Task(
        f"cook:{recipe.key}", stage, recipe.make_ahead or recipe.title, detail, " ".join(storage),
        start, batch.elapsed,
    )  # fmt: skip


def _wash_task(chosen: list[Batch], servings: int) -> Task | None:
    grams: dict[str, float] = defaultdict(float)
    for batch in chosen:
        for _, meal in batch.portions:
            for item in meal.ingredients:
                food = item.food
                if food and food.category == "vegetables" and food.sub_group not in DELICATE:
                    grams[food.name] += (item.grams or 0) * servings
    if not grams:
        return None
    detail = ", ".join(f"{name} {_weight(g)}" for name, g in sorted(grams.items()))
    return Task(
        "wash", "wash", "Wash, peel and chop the vegetables",
        f"{detail}. Wash your hands first, and leave salad, herbs and berries whole.",
        "Keep chopped vegetables covered until you cook them.",
        0, min(25, 4 + 2 * len(grams)),
    )  # fmt: skip


def _store_task(done: list[Batch], start: int) -> Task:
    names = ", ".join(batch.recipe.title for batch in done)
    frozen = [batch.recipe.title for batch in done if batch.freezer]
    storage = "Shallow boxes, lids ajar until cool, then into a fridge at 4 °C or below."
    if frozen:
        storage += f" Freeze the later portions of: {', '.join(frozen)}."
    if any(batch.has_rice for batch in done):
        storage += " Rice first: chill it within 1 hour of cooking."
    return Task(
        f"store:{done[0].recipe.key}", "store", f"Portion, label and chill: {names}"[:200],
        "Divide into portions so it cools fast. Write the eat-by day on each box.",
        storage, start, 3 + 2 * len(done),
    )  # fmt: skip


def schedule(chosen: list[Batch], plan: MealPlan) -> list[Task]:
    """One pair of hands and three pots: new batches start while earlier ones simmer or roast."""
    tasks = []
    now = 0
    if wash := _wash_task(chosen, plan.servings):
        tasks.append(wash)
        now = wash.minutes
    pots: list[tuple[int, Batch]] = []

    def store(done: list[tuple[int, Batch]]) -> None:
        nonlocal now
        task = _store_task([batch for _, batch in done], now)
        tasks.append(task)
        now += task.minutes
        for pot in done:
            pots.remove(pot)

    def store_if_waiting() -> None:
        done = [pot for pot in pots if pot[0] <= now]
        if any(now - end >= (RICE_COOL_WITHIN if b.has_rice else COOL_WITHIN) for end, b in done):
            store(done)

    # Longest first, rice last so it does not sit around, cold jobs while the last pots finish.
    order = sorted(chosen, key=lambda b: (b.cold, b.has_rice, -b.elapsed, b.recipe.key))
    for batch in order:
        store_if_waiting()
        if not batch.cold:
            busy = sorted(end for end, _ in pots if end > now)
            if len(busy) >= MAX_POTS:
                now = busy[-MAX_POTS]
                store_if_waiting()
        task = _cook_task(batch, now, plan)
        tasks.append(task)
        now += batch.hands_on
        if not batch.cold:
            pots.append((task.start_minute + task.minutes, batch))
    while pots:
        first = min(end for end, _ in pots)
        until = max(now, first + 15)
        done = sorted((p for p in pots if p[0] <= until), key=lambda p: (p[0], p[1].recipe.key))
        now = max(now, done[-1][0])
        store(done)
    return sorted(tasks, key=lambda task: task.start_minute)


def sync(db: Session, ctx: UserContext, plan: MealPlan) -> None:
    """Rebuilds the tasks from the plan, keeping ticks by key."""
    tasks = schedule(batches(plan, ctx.profile.max_prep_minutes), plan)
    current = {task.key: task for task in plan.prep_tasks}
    rows = []
    for position, task in enumerate(tasks):
        row = current.get(task.key) or PrepTask(key=task.key)
        for name in ("stage", "title", "detail", "storage", "start_minute", "minutes"):
            setattr(row, name, getattr(task, name))
        row.position = position
        rows.append(row)
    plan.prep_tasks = rows
    db.flush()


def _daily_meal(meal: Meal, place: str | None, batch: Batch | None) -> DailyMeal:
    recipe = meal.recipe
    if recipe is None:
        return DailyMeal(slot=meal.slot, title="Nothing planned", status="fresh", note="")
    title, fresh_note = recipe_title(recipe), recipe_text(recipe)["fresh_note"]
    if place is None or batch is None:
        whole = (recipe.prep_minutes or 0) + (recipe.cook_minutes or 0)
        note = f"Make it on the day, about {whole} min." if whole else "Make it on the day."
        return DailyMeal(slot=meal.slot, title=title, status="fresh", note=tr(note))
    notes = []
    if place == "freezer":
        notes.append("Move it from the freezer to the fridge the night before.")
    if fresh_note:
        notes.append(f"{fresh_note.rstrip('.')}.")
    if not batch.cold and "breakfast" not in recipe.slots and "snack" not in recipe.slots:
        notes.append("Reheat until steaming, unless you eat it cold straight from the fridge.")
    status = "finish" if recipe.fresh_note else "ready"
    note = " ".join(tr(part) for part in notes)
    return DailyMeal(slot=meal.slot, title=title, status=status, note=note)


def _names(plan: MealPlan) -> dict[str, str]:
    """English to shown text for the names and recipe phrases inside stored tasks."""
    if current_locale() == "en":
        return {}
    meals = [meal for day in plan.days for meal in day.meals]
    names = food_names(item.food for meal in meals for item in meal.ingredients if item.food)
    for recipe in (meal.recipe for meal in meals if meal.recipe):
        text = recipe_text(recipe)
        names[recipe.title] = recipe_title(recipe)
        for field_name in ("make_ahead", "fresh_note"):
            if original := getattr(recipe, field_name):
                names[original] = text[field_name].rstrip(".")
    return names


def _task_out(task: PrepTask, names: dict[str, str]) -> PrepTaskOut:
    out = PrepTaskOut.model_validate(task)
    out.title = names.get(out.title) or tr(out.title, names=names)
    out.detail = tr(out.detail, names=names)
    out.storage = tr_sentences(out.storage, names=names)
    return out


def _out(plan: MealPlan, max_minutes: int) -> PrepPlanOut:
    chosen = {batch.recipe.id: batch for batch in batches(plan, max_minutes)}
    fresh: dict[str, set[date]] = defaultdict(set)
    freeze: dict[str, set[date]] = defaultdict(set)
    daily = []
    for day in plan.days:
        rows = []
        for meal in day.meals:
            batch = chosen.get(meal.recipe_id) if meal.recipe_id else None
            place = timing.storage(meal.recipe, day.day, plan.week_start) if batch else None
            row = _daily_meal(meal, place, batch)
            rows.append(row)
            for food in (item.food for item in meal.ingredients if item.food):
                raw_days = RAW_PROTEIN.get(food.sub_group)
                if row.status == "fresh" and raw_days is not None:
                    fresh[food_name(food)].add(day.day)
                    if timing.age_in_days(day.day, plan.week_start) > raw_days:
                        freeze[food_name(food)].add(day.day)
                elif row.status != "ready" and food.sub_group in DELICATE:
                    fresh[food_name(food)].add(day.day)
        daily.append(DailyPrep(date=day.day, meals=rows))
    names = _names(plan)
    tips = list(TIPS)
    if freeze:
        later = "; ".join(
            f"{name} ({tr(_days(list(days)))})" for name, days in sorted(freeze.items())
        )
        tips.insert(0, f"Buy these within a day of cooking, or freeze them raw on Sunday: {later}.")
    return PrepPlanOut(
        week_start=plan.week_start,
        prep_day=plan.week_start - timedelta(days=1),
        total_minutes=max((t.start_minute + t.minutes for t in plan.prep_tasks), default=0),
        tasks=[_task_out(task, names) for task in plan.prep_tasks],
        fresh=[
            FreshFood(food=name, days=sorted(days))
            for name, days in by_shown_name(sorted(fresh.items()), lambda pair: pair[0])
        ],
        storage_tips=tips,
        daily=daily,
    )


def read(db: Session, ctx: UserContext, week: date) -> PrepPlanOut | None:
    plan = meal_plans.plan(db, ctx.user.id, monday_of(week))
    return _out(plan, ctx.profile.max_prep_minutes) if plan else None


def check_task(db: Session, ctx: UserContext, task_id: uuid.UUID, checked: bool) -> PrepPlanOut:
    found = meal_plans.prep_task(db, ctx.user.id, task_id)
    if found is None:
        raise NotFound("We couldn't find that task.")
    task, week_start = found
    task.checked = checked
    db.commit()
    plan = meal_plans.plan(db, ctx.user.id, week_start)
    return _out(plan, ctx.profile.max_prep_minutes)
