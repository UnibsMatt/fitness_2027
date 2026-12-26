"""Catalogue content in the current language. Anything missing falls back to English."""

import json
from collections.abc import Callable, Iterable
from functools import lru_cache
from pathlib import Path

from app.core.i18n import current_locale

LOCALES = Path(__file__).parents[1] / "locales"


@lru_cache
def _catalogue(filename: str) -> dict[str, dict]:
    try:
        return json.loads((LOCALES / filename).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def italian_exercise_name(key: str) -> str:
    """In any language, so that search finds it."""
    return _catalogue("it_exercises.json").get(key, {}).get("name") or ""


def exercise_text(key: str) -> dict:
    """name, description, technique and caution to show instead of the stored ones."""
    if current_locale() != "it":
        return {}
    return {k: v for k, v in _catalogue("it_exercises.json").get(key, {}).items() if v}


def exercise_name(exercise) -> str:
    return exercise_text(exercise.key).get("name") or exercise.name


def food_name(food) -> str:
    return (current_locale() == "it" and food.name_it) or food.name


def recipe_title(recipe) -> str:
    return (current_locale() == "it" and recipe.title_it) or recipe.title


def recipe_text(recipe) -> dict:
    """steps, make_ahead and fresh_note in the current language."""
    translated = {}
    if current_locale() == "it":
        translated = _catalogue("it_recipes.json").get(recipe.key, {})
    return {
        name: translated.get(name) or getattr(recipe, name)
        for name in ("steps", "make_ahead", "fresh_note")
    }


def food_names(foods: Iterable) -> dict[str, str]:
    """English to shown name, for food names inside longer texts."""
    if current_locale() != "it":
        return {}
    return {food.name: food_name(food) for food in foods}


def by_shown_name[T](items: Iterable[T], name: Callable[[T], str]) -> list[T]:
    """Italian lists are re-sorted; English ones keep the order they came in."""
    items = list(items)
    if current_locale() != "it":
        return items
    return sorted(items, key=lambda item: name(item).casefold())
