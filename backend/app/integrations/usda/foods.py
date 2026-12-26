"""Generic foods from USDA FoodData Central (public domain)."""

from datetime import timedelta
from typing import Any, TypedDict

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import DomainError, UpstreamUnavailable
from app.integrations.client import Source, fetch, number, words_only

# Several ids can hold energy; the first one present wins.
NUTRIENTS = {
    "energy_kcal": ((1008, 2048, 2047), 950), "protein_g": ((1003,), 100),
    "carbs_g": ((1005,), 100), "fat_g": ((1004,), 100), "fiber_g": ((1079,), 100),
}  # fmt: skip


class UsdaRecord(TypedDict):
    external_id: str
    name: str
    category: str
    per_100g: dict[str, float | None]


def _source() -> Source:
    key = get_settings().usda_api_key
    if not key:
        raise UpstreamUnavailable("USDA search isn't set up on this server. It needs an API key.")
    return Source(
        "usda", "USDA FoodData Central", "https://api.nal.usda.gov/fdc/v1", timedelta(days=30),
        {"X-Api-Key": key},
    )  # fmt: skip


def _record(raw: dict[str, Any]) -> UsdaRecord:
    amounts: dict[int, object] = {}
    for item in raw.get("foodNutrients") or []:
        # Search results are flat; a single record nests the nutrient.
        nutrient_id = item.get("nutrientId") or (item.get("nutrient") or {}).get("id")
        amounts[nutrient_id] = item.get("value", item.get("amount"))
    category = raw.get("foodCategory") or ""
    if isinstance(category, dict):
        category = category.get("description") or ""
    return {
        "external_id": str(raw["fdcId"]),
        "name": " ".join(str(raw["description"]).split())[:200],
        "category": str(category)[:80],
        "per_100g": {
            name: next((v for i in ids if (v := number(amounts.get(i), highest)) is not None), None)
            for name, (ids, highest) in NUTRIENTS.items()
        },
    }


def search_foods(db: Session, query: str) -> list[UsdaRecord]:
    query = words_only(query)
    params = {"query": query, "dataType": "Foundation,SR Legacy", "pageSize": 20}
    return fetch(
        db, _source(), "/foods/search", params, f"search:{query}",
        lambda payload: [_record(food) for food in payload["foods"]],
    )  # fmt: skip


def get_food(db: Session, external_id: str) -> UsdaRecord | None:
    if not (external_id.isascii() and external_id.isdigit() and len(external_id) <= 10):
        raise DomainError("That is not a USDA food id.")
    return fetch(
        db, _source(), f"/food/{external_id}", {}, f"food:{external_id}",
        lambda payload: _record(payload) if payload else None,
    )  # fmt: skip
