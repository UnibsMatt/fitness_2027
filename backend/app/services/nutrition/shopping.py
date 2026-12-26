import math
import uuid
from dataclasses import dataclass, field
from datetime import date

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.core.content import food_name
from app.core.errors import DomainError, NotFound
from app.core.i18n import tr_parts
from app.models import Food, MealPlan, ShoppingList, ShoppingListItem
from app.repositories import meal_plans
from app.schemas.nutrition import ShoppingItemInput, ShoppingItemOut, ShoppingListOut
from app.services.nutrition.exclusions import Exclusions, is_water
from app.services.nutrition.presenter import first_active_day

CATEGORIES = ("vegetables", "fruit", "protein", "dairy", "grains", "other")
CANS = {
    "chickpeas": (240, "drained"), "white_beans": (240, "drained"),
    "kidney_beans": (240, "drained"), "tomato_passata": (400, "each"),
    "coconut_milk": (400, "each"),
}  # fmt: skip
LEMON_JUICE_GRAMS = 45
WEIGHED = {
    "pasta": "Dry weight", "grain": "Dry weight", "lean_meat": "Raw weight",
    "red_meat": "Raw weight", "white_fish": "Raw weight", "oily_fish": "Raw weight",
    "shellfish": "Raw, shelled weight", "canned_fish": "Drained weight",
}  # fmt: skip


@dataclass
class Need:
    food: Food | None
    name: str
    grams: float | None = None
    unmeasured: list[str] = field(default_factory=list)


def _plural(name: str, count: int) -> str:
    if count == 1 or name == "tbsp":
        return name
    return name + ("es" if name.endswith(("o", "ch")) else "s")


def _amount_hint(food: Food, grams: float) -> str:
    if food.key in CANS:
        size, kind = CANS[food.key]
        count = math.ceil(grams / size)
        return f"About {count} {_plural('can', count)} ({size} g {kind})"
    if food.key == "lemon":
        count = math.ceil(grams / LEMON_JUICE_GRAMS)
        return f"Juice of about {count} {_plural('lemon', count)}"
    if food.unit_name and food.unit_grams:
        count = math.ceil(grams / food.unit_grams - 0.05)
        return f"About {count} {_plural(food.unit_name, count)}"
    return WEIGHED.get(food.sub_group, "")


def _note(need: Need, allergens: list[str]) -> str:
    parts = []
    if need.food and need.grams is not None:
        parts.append(_amount_hint(need.food, need.grams))
    if need.unmeasured:
        extra = ", ".join(dict.fromkeys(need.unmeasured))
        parts.append(f"{'Plus' if need.grams is not None else 'Recipe says'}: {extra}")
    packaged = need.food is None or need.food.category not in ("vegetables", "fruit")
    if allergens and packaged:
        parts.append(f"Check the label for {', '.join(allergens)}")
    return ". ".join(part for part in parts if part)[:200]


def _needs(plan: MealPlan, start: date) -> dict[str, Need]:
    needs: dict[str, Need] = {}
    for day in plan.days:
        if day.day < start:
            continue
        for item in (item for meal in day.meals for item in meal.ingredients):
            if item.food is None and is_water(item.label):
                continue
            key = str(item.food_id) if item.food else item.label.casefold()
            name = item.food.name if item.food else item.label
            need = needs.setdefault(key, Need(item.food, name))
            if item.grams is None:
                need.unmeasured.append(item.measure or "to taste")
            else:
                need.grams = (need.grams or 0) + item.grams * plan.servings
    return needs


def sync(db: Session, ctx: UserContext, plan: MealPlan, exclusions: Exclusions) -> None:
    """Rebuilds the list from the plan, keeping ticks and the user's own items."""
    shopping = plan.shopping_list
    if shopping is None:
        shopping = plan.shopping_list = ShoppingList(user_id=plan.user_id)
    needs = _needs(plan, first_active_day(plan, ctx.profile.timezone))
    current: dict[str, ShoppingListItem] = {}
    for item in list(shopping.items):
        if item.is_manual:
            continue
        key = str(item.food_id) if item.food_id else item.name.casefold()
        if key in needs:
            current[key] = item
        else:
            shopping.items.remove(item)
    allergens = sorted(exclusions.rules.allergies)
    for key, need in needs.items():
        item = current.get(key)
        if item is None:
            item = ShoppingListItem(food_id=need.food.id if need.food else None)
            shopping.items.append(item)
        item.name = need.name
        item.category = need.food.category if need.food else "other"
        item.grams = None if need.grams is None else round(need.grams, 1)
        item.note = _note(need, allergens)
        item.in_pantry = bool(need.food and need.food.key in ctx.profile.pantry)
    db.flush()


def _name(item: ShoppingListItem) -> str:
    return food_name(item.food) if item.food else item.name


def _out(item: ShoppingListItem) -> ShoppingItemOut:
    names = ShoppingItemOut.model_fields.keys() - {"name", "note", "unit_name", "unit_grams"}
    return ShoppingItemOut(
        **{name: getattr(item, name) for name in names},
        name=_name(item),
        # The user's own items keep their words; generated notes are stored in English.
        note=item.note if item.is_manual else tr_parts(item.note, ". "),
        unit_name=item.food.unit_name if item.food else None,
        unit_grams=item.food.unit_grams if item.food else None,
    )


def read(db: Session, ctx: UserContext, week: date) -> ShoppingListOut | None:
    week_start = monday_of(week)
    found = meal_plans.shopping_list(db, ctx.user.id, week_start)
    if found is None:
        return None
    items = sorted(found.items, key=lambda i: (CATEGORIES.index(i.category), _name(i).casefold()))
    return ShoppingListOut(id=found.id, week_start=week_start, items=[_out(i) for i in items])


def counts(db: Session, user_id: uuid.UUID, week_start: date) -> tuple[int, int]:
    """(to buy, ticked). Things already in the pantry are not counted."""
    found = meal_plans.shopping_list(db, user_id, week_start)
    items = [item for item in found.items if not item.in_pantry] if found else []
    return len(items), sum(item.checked for item in items)


def add_item(
    db: Session, ctx: UserContext, list_id: uuid.UUID, data: ShoppingItemInput
) -> ShoppingItemOut:
    found = db.get(ShoppingList, list_id)
    if found is None or found.user_id != ctx.user.id:
        raise NotFound("We couldn't find that shopping list.")
    if sum(item.is_manual for item in found.items) >= 200:
        raise DomainError("That's a lot of extras. Remove some before adding more.")
    item = ShoppingListItem(**data.model_dump(), is_manual=True, checked=False, in_pantry=False)
    found.items.append(item)
    db.commit()
    return _out(item)


def _item(db: Session, ctx: UserContext, item_id: uuid.UUID) -> ShoppingListItem:
    item = meal_plans.shopping_item(db, ctx.user.id, item_id)
    if item is None:
        raise NotFound("We couldn't find that item.")
    return item


def check_item(db: Session, ctx: UserContext, item_id: uuid.UUID, checked: bool) -> ShoppingItemOut:
    item = _item(db, ctx, item_id)
    item.checked = checked
    db.commit()
    return _out(item)


def delete_item(db: Session, ctx: UserContext, item_id: uuid.UUID) -> None:
    item = _item(db, ctx, item_id)
    if not item.is_manual:
        raise DomainError(
            "This comes from your meal plan. Tick it off, or change the meal instead."
        )
    db.delete(item)
    db.commit()
