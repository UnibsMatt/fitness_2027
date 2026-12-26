"""The local catalogue plus foods a user imports from USDA or Open Food Facts."""

import re

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import by_shown_name, food_name
from app.core.errors import NotFound
from app.core.i18n import tr
from app.integrations import open_food_facts, usda
from app.integrations.open_food_facts import Product
from app.models import Food
from app.repositories import foods
from app.schemas.nutrition import FoodOut, ProductOut, UsdaFood
from app.services.nutrition import nutrition
from app.services.nutrition.exclusions import Exclusions, infer_allergens
from app.services.nutrition.presenter import View
from app.services.nutrition.rules import exclusions_for
from app.services.nutrition.text import positions, words

MAX_RESULTS = 60
USDA_CATEGORIES = (
    ("vegetable", "vegetables"), ("fruit", "fruit"), ("dairy", "dairy"), ("egg", "protein"),
    ("poultry", "protein"), ("beef", "protein"), ("pork", "protein"), ("lamb", "protein"),
    ("fish", "protein"), ("sausage", "protein"), ("cereal", "grains"), ("baked", "grains"),
    ("grain", "grains"),
)  # fmt: skip


def matches(query: str, *names: str) -> bool:
    """Every query word starts a word of the names, or matches one after plural handling."""
    text = tuple(word for name in names for word in words(name))
    return all(
        any(word.startswith(part) for word in text) or positions(text, (part,), "en it")
        for part in words(query)
    )


def search(db: Session, ctx: UserContext, query: str) -> list[FoodOut]:
    view = View(db, ctx)
    found = [
        food
        for food in view.exclusions.catalogue.values()
        if matches(query, food.name, food.name_it, *food.aliases)
    ]
    found = by_shown_name(found, food_name)
    return [view.food(food) for food in (found if not query else found[:MAX_RESULTS])]


def _parts(text: str) -> list[str]:
    """An ingredient list as single ingredients, so each one can be checked."""
    return [part.strip()[:300] for part in re.split(r"[,;:()\[\]•]", text) if part.strip()]


def product_food(product: Product, ctx: UserContext) -> Food:
    texts = _parts(product["ingredients_text"])
    for part in product["ingredients"]:
        texts += _parts(part)
    allergens = set(product["allergens"])
    for text in (product["name"], *texts):
        allergens |= infer_allergens(text, declared_only=True)
    return Food(
        key=f"off-{product['barcode']}-{ctx.user.id.hex}",
        owner_id=ctx.user.id,
        name=product["name"],
        name_it="",
        category="other",
        allergens=sorted(allergens),
        allergens_verified=product["allergens_verified"],
        tags=product["diet_tags"],
        contains=list(dict.fromkeys(texts)),
        aliases=[product["brand"][:80]] if product["brand"] else [],
        sub_group="",
        color="#9a9a90",
        unit_name=None,
        unit_grams=None,
        nutrients=product["per_100g"],
        source="open_food_facts",
        source_ref=product["barcode"],
    )


def _product_out(product: Product, ctx: UserContext, exclusions: Exclusions) -> ProductOut:
    food = product_food(product, ctx)
    shown = {name: product[name] for name in ("barcode", "name", "brand", "image_url")}
    if shown["name"] == "Unnamed product":
        shown["name"] = tr(shown["name"])
    return ProductOut(
        **shown,
        ingredients_text=product["ingredients_text"],
        allergens=food.allergens,
        allergens_verified=food.allergens_verified,
        per_100g=nutrition.per_100g(food.nutrients, ctx.policy.show_energy),
        blocked_by=[tr(reason) for reason in exclusions.food(food)],
    )


def search_products(db: Session, ctx: UserContext, query: str) -> list[ProductOut]:
    found = open_food_facts.search_products(db, query)
    exclusions = exclusions_for(db, ctx)
    return [_product_out(product, ctx, exclusions) for product in found]


def _product(db: Session, barcode: str) -> Product:
    product = open_food_facts.get_product(db, barcode)
    if product is None:
        raise NotFound("Open Food Facts doesn't know this barcode.")
    return product


def read_product(db: Session, ctx: UserContext, barcode: str) -> ProductOut:
    return _product_out(_product(db, barcode), ctx, exclusions_for(db, ctx))


def _save(db: Session, ctx: UserContext, food: Food) -> FoodOut:
    existing = foods.by_key(db, food.key)
    if existing:
        skipped = {"id", "created_at", "updated_at"}
        for column in Food.__table__.columns:
            if column.key not in skipped:
                setattr(existing, column.key, getattr(food, column.key))
        food = existing
    else:
        db.add(food)
    db.commit()
    return View(db, ctx).food(food)


def save_product(db: Session, ctx: UserContext, barcode: str) -> FoodOut:
    return _save(db, ctx, product_food(_product(db, barcode), ctx))


def search_usda(db: Session, ctx: UserContext, query: str) -> list[UsdaFood]:
    return [
        UsdaFood(
            external_id=record["external_id"],
            name=record["name"],
            per_100g=nutrition.per_100g(record["per_100g"], ctx.policy.show_energy),
        )
        for record in usda.search_foods(db, query)
    ]


def save_usda(db: Session, ctx: UserContext, external_id: str) -> FoodOut:
    record = usda.get_food(db, external_id)
    if record is None:
        raise NotFound("USDA doesn't have this food any more.")
    group = record["category"].lower()
    food = Food(
        key=f"usda-{record['external_id']}-{ctx.user.id.hex}",
        owner_id=ctx.user.id,
        name=record["name"],
        name_it="",
        category=next((ours for word, ours in USDA_CATEGORIES if word in group), "other"),
        # USDA records do not declare allergens, so these stay unconfirmed.
        allergens=sorted(infer_allergens(record["name"], declared_only=True)),
        allergens_verified=False,
        tags=[],
        contains=[],
        aliases=[],
        sub_group="",
        color="#9a9a90",
        unit_name=None,
        unit_grams=None,
        nutrients=record["per_100g"],
        source="usda",
        source_ref=record["external_id"],
    )
    return _save(db, ctx, food)
