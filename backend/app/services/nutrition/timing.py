"""How long a recipe takes on the day, with and without Sunday preparation."""

import re
from datetime import date

from app.models import Recipe, UserProfile

REHEAT_MINUTES = 5
FINISH_MINUTES = (("risotto", 25), ("rice", 20), ("polenta", 20), ("pasta", 15))
COOKING = re.compile(r"\b(cook|boil|make|steam|soak|scramble|crisp)\b", re.IGNORECASE)


def age_in_days(day: date, week_start: date) -> int:
    """Food is prepared on the Sunday before, so Monday's portion is one day old."""
    return (day - week_start).days + 1


def storage(recipe: Recipe, day: date, week_start: date) -> str | None:
    """How a portion made on Sunday would keep until `day`: fridge, freezer or not at all."""
    if not recipe.make_ahead or recipe.fridge_days is None:
        return None
    if age_in_days(day, week_start) <= recipe.fridge_days:
        return "fridge"
    return "freezer" if recipe.freezable else None


def finish_minutes(recipe: Recipe) -> int:
    """Estimated work left on the day once the make-ahead part is done."""
    note = (recipe.fresh_note or "").lower()
    if not COOKING.search(note):
        return REHEAT_MINUTES
    return next((minutes for word, minutes in FINISH_MINUTES if word in note), 10)


def fits(recipe: Recipe, day: date, week_start: date, profile: UserProfile) -> bool:
    """The time limit applies per recipe, Monday to Friday."""
    if day.weekday() >= 5:
        return True
    if recipe.prep_minutes is None or recipe.cook_minutes is None:
        return False
    if recipe.prep_minutes + recipe.cook_minutes <= profile.max_prep_minutes:
        return True
    return (
        storage(recipe, day, week_start) is not None
        and finish_minutes(recipe) <= profile.max_prep_minutes
    )
