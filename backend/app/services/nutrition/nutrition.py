"""Nutrition sums. A value we do not have stays unknown; nothing is guessed."""

from collections.abc import Iterable, Mapping

from app.schemas.nutrition import Nutrients, NutritionOut
from app.services.nutrition.exclusions import is_water

FIELDS = ("energy_kcal", "protein_g", "carbs_g", "fat_g", "fiber_g")


def _rounded(name: str, value: float | None) -> float | None:
    return None if value is None else round(value, 0 if name == "energy_kcal" else 1)


def _build(values: Mapping[str, float | None], show_energy: bool) -> dict[str, float | None]:
    return {
        name: None if name == "energy_kcal" and not show_energy else _rounded(name, values[name])
        for name in FIELDS
    }


def per_100g(values: Mapping[str, float | None], show_energy: bool) -> Nutrients:
    return Nutrients(**_build({name: values.get(name) for name in FIELDS}, show_energy))


def of_ingredients(items: Iterable, show_energy: bool) -> NutritionOut:
    """One serving. "partial" means the true total is higher than shown."""
    totals: dict[str, float | None] = dict.fromkeys(FIELDS)
    complete = True
    for item in items:
        if item.food is None and is_water(item.label):
            continue
        for name in FIELDS:
            value = item.food.nutrients.get(name) if item.food else None
            if value is None or item.grams is None:
                complete = False
            else:
                totals[name] = (totals[name] or 0) + value * item.grams / 100
    return _with_basis(totals, complete, show_energy)


def total(parts: Iterable[NutritionOut], show_energy: bool) -> NutritionOut:
    totals: dict[str, float | None] = dict.fromkeys(FIELDS)
    complete = True
    for part in parts:
        complete = complete and part.basis in ("verified", "estimated")
        for name in FIELDS:
            value = getattr(part, name)
            if value is not None:
                totals[name] = (totals[name] or 0) + value
    return _with_basis(totals, complete, show_energy)


def _with_basis(totals: dict, complete: bool, show_energy: bool) -> NutritionOut:
    known = any(value is not None for value in totals.values())
    basis = "unavailable" if not known else "estimated" if complete else "partial"
    return NutritionOut(**_build(totals, show_energy), basis=basis)
