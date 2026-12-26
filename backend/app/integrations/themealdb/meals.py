"""Recipes from TheMealDB."""

import re
from datetime import timedelta
from typing import Any, TypedDict

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import DomainError
from app.integrations.client import Source, fetch, https_image, words_only

IMAGE_HOSTS = ("www.themealdb.com", "themealdb.com")
STEP_LABEL = re.compile(r"^(step\s*)?\d*[.):]?$", re.IGNORECASE)
STEP_PREFIX = re.compile(r"^(step\s*\d+\s*[.:)-]*|\d+\s*[.)]|[▢•*-])\s*", re.IGNORECASE)


class MealCard(TypedDict):
    external_id: str
    title: str
    image_url: str | None
    area: str


class MealRecord(MealCard):
    category: str
    steps: list[str]
    ingredients: list[tuple[str, str]]  # name, measure


def _source() -> Source:
    key = get_settings().themealdb_api_key
    return Source(
        "themealdb", "TheMealDB", f"https://www.themealdb.com/api/json/v1/{key}", timedelta(days=7)
    )


def _clean(value: object, limit: int = 200) -> str:
    return " ".join(str(value or "").split())[:limit]


def _card(raw: dict[str, Any]) -> MealCard:
    return {
        "external_id": str(raw["idMeal"]),
        "title": _clean(raw["strMeal"]),
        "image_url": https_image(raw.get("strMealThumb"), IMAGE_HOSTS),
        "area": _clean(raw.get("strArea"), 40),
    }


def split_steps(text: str) -> list[str]:
    lines = [" ".join(line.split()) for line in re.split(r"[\r\n]+", text)]
    lines = [STEP_PREFIX.sub("", line) for line in lines if not STEP_LABEL.match(line)]
    if len(lines) == 1:
        sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z])", lines[0])
        lines = [" ".join(sentences[n : n + 2]) for n in range(0, len(sentences), 2)]
    return [line for line in lines if line]


def _record(raw: dict[str, Any]) -> MealRecord:
    pairs = [
        (_clean(raw.get(f"strIngredient{n}")), _clean(raw.get(f"strMeasure{n}"), 60))
        for n in range(1, 21)
    ]
    return {
        **_card(raw),
        "category": _clean(raw.get("strCategory"), 40),
        "steps": split_steps(str(raw.get("strInstructions") or ""))[:60],
        "ingredients": [(name, measure) for name, measure in pairs if name],
    }


def find_meals(db: Session, query: str, area: str) -> list[MealCard]:
    query, area = words_only(query), words_only(area)
    if query:
        path, params, key = "/search.php", {"s": query}, f"search:{query}"
    else:
        area = area or "italian"
        path, params, key = "/filter.php", {"a": area.title()}, f"area:{area}"

    def trim(payload: dict[str, Any]) -> list[MealCard]:
        meals = payload["meals"]
        return [_card(meal) for meal in meals] if isinstance(meals, list) else []

    cards = fetch(db, _source(), path, params, key, trim)
    # The area listing does not always repeat the area.
    return [c for c in cards if not (query and area) or c["area"].lower() == area]


def get_meal(db: Session, external_id: str) -> MealRecord | None:
    if not (external_id.isascii() and external_id.isdigit() and len(external_id) <= 10):
        raise DomainError("That is not a recipe id.")

    def trim(payload: dict[str, Any]) -> MealRecord | None:
        meals = payload["meals"]
        return _record(meals[0]) if isinstance(meals, list) and meals else None

    return fetch(db, _source(), "/lookup.php", {"i": external_id}, f"meal:{external_id}", trim)
