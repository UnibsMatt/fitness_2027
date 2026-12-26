"""Packaged products from Open Food Facts (ODbL, community data)."""

from datetime import timedelta
from typing import Any, TypedDict

from sqlalchemy.orm import Session

from app.core.errors import DomainError, UpstreamUnavailable
from app.integrations.client import Source, fetch, https_image, number, words_only

PRODUCTS = Source(
    "open_food_facts", "Open Food Facts", "https://world.openfoodfacts.org", timedelta(days=7)
)
# A second index of the same data. The first one often answers 503 to searches.
SEARCH = Source(
    "off_search", "Open Food Facts", "https://search.openfoodfacts.org", timedelta(days=1)
)
IMAGE_HOSTS = ("images.openfoodfacts.org", "static.openfoodfacts.org")
FIELDS = (
    "code,product_name,brands,image_front_url,ingredients_text,ingredients_text_en,ingredients_tags,"
    "allergens_tags,traces_tags,ingredients_analysis_tags,nutriments"
)
ALLERGENS = {
    "gluten": "gluten", "wheat": "gluten", "barley": "gluten", "rye": "gluten", "oats": "gluten",
    "spelt": "gluten", "kamut": "gluten", "crustaceans": "crustaceans", "eggs": "eggs",
    "fish": "fish", "peanuts": "peanuts", "soybeans": "soy", "soy": "soy", "milk": "milk",
    "nuts": "nuts", "celery": "celery", "mustard": "mustard", "sesame-seeds": "sesame",
    "sesame": "sesame", "sulphur-dioxide-and-sulphites": "sulphites", "sulphites": "sulphites",
    "lupin": "lupin", "molluscs": "molluscs",
}  # fmt: skip
NUTRIENTS = {
    "energy_kcal": ("energy-kcal_100g", 950), "protein_g": ("proteins_100g", 100),
    "carbs_g": ("carbohydrates_100g", 100), "fat_g": ("fat_100g", 100),
    "fiber_g": ("fiber_100g", 100),
}  # fmt: skip


class Product(TypedDict):
    barcode: str
    name: str
    brand: str
    image_url: str | None
    ingredients_text: str
    ingredients: list[str]  # canonical English names, whatever the label's language
    allergens: list[str]  # declared, plus "may contain"
    allergens_verified: bool
    diet_tags: list[str]
    per_100g: dict[str, float | None]


def _text(value: object, limit: int) -> str:
    if isinstance(value, list):
        value = ", ".join(str(part).split(":")[-1] for part in value)
    return " ".join(str(value or "").split())[:limit]


def _tags(raw: dict[str, Any], name: str) -> list[str]:
    value = raw.get(name)
    return [str(tag) for tag in value] if isinstance(value, list) else []


def _diet_tags(analysis: list[str]) -> list[str]:
    known = {
        "en:vegan": "diet_vegan", "en:vegetarian": "diet_vegetarian",
        "en:non-vegan": "diet_not_vegan", "en:non-vegetarian": "diet_not_vegetarian",
    }  # fmt: skip
    return [known[tag] for tag in analysis if tag in known]


def _product(raw: dict[str, Any]) -> Product:
    declared = _tags(raw, "allergens_tags")
    ids = [tag.removeprefix("en:") for tag in declared + _tags(raw, "traces_tags")]
    text = _text(raw.get("ingredients_text"), 3000)
    english = _text(raw.get("ingredients_text_en"), 3000)
    values = raw.get("nutriments") if isinstance(raw.get("nutriments"), dict) else {}
    # An empty allergen list may just mean nobody filled it in, and an unknown tag is a warning.
    verified = bool(declared) and bool(text) and all(tag in ALLERGENS for tag in ids)
    ingredients = [
        tag.removeprefix("en:").replace("-", " ")
        for tag in _tags(raw, "ingredients_tags")
        if tag.startswith("en:")
    ]
    if english and english != text:
        ingredients.append(english)
    return {
        "barcode": str(raw.get("code") or ""),
        "name": _text(raw.get("product_name"), 200) or "Unnamed product",
        "brand": _text(raw.get("brands"), 100),
        "image_url": https_image(raw.get("image_front_url"), IMAGE_HOSTS),
        "ingredients_text": text,
        "ingredients": ingredients[:200],
        "allergens": sorted({ALLERGENS[tag] for tag in ids if tag in ALLERGENS}),
        "allergens_verified": verified,
        "diet_tags": _diet_tags(_tags(raw, "ingredients_analysis_tags")),
        "per_100g": {
            name: number(values.get(key), highest) for name, (key, highest) in NUTRIENTS.items()
        },
    }


def check_barcode(barcode: str) -> str:
    if not (barcode.isascii() and barcode.isdigit() and 8 <= len(barcode) <= 14):
        raise DomainError("A barcode has 8 to 14 digits.")
    return barcode


def get_product(db: Session, barcode: str) -> Product | None:
    check_barcode(barcode)

    def trim(payload: dict[str, Any] | None) -> Product | None:
        raw = (payload or {}).get("product")
        return _product({**raw, "code": barcode}) if raw else None

    path = f"/api/v2/product/{barcode}.json"
    return fetch(db, PRODUCTS, path, {"fields": FIELDS}, f"product:{barcode}", trim)


def _list(rows: list[dict[str, Any]]) -> list[Product]:
    products = [_product(row) for row in rows if row.get("product_name")]
    return [p for p in products if p["barcode"].isdigit() and 8 <= len(p["barcode"]) <= 14]


def search_products(db: Session, query: str) -> list[Product]:
    query = words_only(query)
    params = {
        "search_terms": query, "search_simple": 1, "action": "process", "json": 1,
        "page_size": 20, "fields": FIELDS,
    }  # fmt: skip
    try:
        return fetch(
            db, PRODUCTS, "/cgi/search.pl", params, f"search:{query}",
            lambda payload: _list(payload["products"]),
        )  # fmt: skip
    except UpstreamUnavailable:
        return fetch(
            db, SEARCH, "/search", {"q": query, "page_size": 20, "fields": FIELDS},
            f"search:{query}", lambda payload: _list(payload["hits"]),
        )  # fmt: skip
