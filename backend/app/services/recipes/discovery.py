"""Finds recipes on TheMealDB and saves them to the shared catalogue."""

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.content import recipe_title
from app.core.errors import NotFound, UpstreamUnavailable
from app.integrations import themealdb
from app.integrations.themealdb import MealRecord
from app.models import Food, Recipe, RecipeIngredient
from app.repositories import foods, recipes
from app.schemas.nutrition import DiscoveredRecipe
from app.services.nutrition.exclusions import is_water
from app.services.nutrition.lookup import matches
from app.services.nutrition.text import Words, forms, words
from app.services.recipes.measures import ASSUMED_SERVINGS, per_serving

PREFIX = "themealdb-"
# Words that describe the cut or size without changing what the food is.
PLAIN_WORDS = {
    "fresh", "freshly", "chopped", "sliced", "diced", "grated", "large", "small", "medium",
    "crushed", "finely", "peeled", "raw", "whole", "baby", "organic", "free", "range",
}  # fmt: skip
SLOTS = {
    "Breakfast": ["breakfast"], "Dessert": ["snack"], "Side": ["snack"], "Starter": ["snack"],
}  # fmt: skip


class Matcher:
    """Exact names only: a near miss stays unmapped, as a wrong match could hide an allergen."""

    def __init__(self, catalogue: list[Food]):
        self._names: dict[Words, Food] = {}
        for food in catalogue:
            for name in (food.key, food.name, *food.aliases):
                self._names.setdefault(self._key(words(name)), food)

    @staticmethod
    def _key(phrase: Words) -> Words:
        return tuple(min(forms(word, "en"), key=lambda form: (len(form), form)) for word in phrase)

    def find(self, name: str) -> Food | None:
        phrase = words(name)
        plain = tuple(word for word in phrase if word not in PLAIN_WORDS)
        return self._names.get(self._key(phrase)) or (
            self._names.get(self._key(plain)) if plain else None
        )


def _ingredient(position: int, name: str, measure: str, matcher: Matcher) -> RecipeIngredient:
    food = matcher.find(name)
    amount = f"{measure} for {ASSUMED_SERVINGS} (assumed)" if measure else ""
    return RecipeIngredient(
        position=position,
        food=food,
        label=name,
        measure=amount[:120],
        grams=per_serving(measure, food) if food else None,
    )


def build_recipe(record: MealRecord, catalogue: list[Food]) -> Recipe:
    matcher = Matcher(catalogue)
    items = [
        _ingredient(n, name, measure, matcher)
        for n, (name, measure) in enumerate(record["ingredients"])
    ]
    known = [item.food for item in items if item.food]
    tags = [f"assumes_{ASSUMED_SERVINGS}_servings"]
    if any("legumes" in food.tags for food in known):
        tags.append("legume")
    if any("fish" in food.tags for food in known):
        tags.append("fish")
    return Recipe(
        key=PREFIX + record["external_id"],
        title=record["title"],
        title_it="",
        slots=SLOTS.get(record["category"], ["lunch", "dinner"]),
        prep_minutes=None,
        cook_minutes=None,
        cost=2,
        tags=tags,
        steps=record["steps"],
        image_url=record["image_url"],
        source="themealdb",
        source_url=f"https://www.themealdb.com/meal/{record['external_id']}",
        fully_mapped=bool(items) and all(i.food or is_water(i.label) for i in items),
        ingredients=items,
    )


def _from_catalogue(db: Session, query: str) -> list[DiscoveredRecipe]:
    return [
        DiscoveredRecipe(
            external_id=recipe.key.removeprefix(PREFIX),
            title=recipe_title(recipe),
            image_url=recipe.image_url,
            saved_recipe_id=recipe.id,
        )
        for recipe in recipes.every(db)
        if matches(query, recipe.title, recipe.title_it)
    ]


def discover(db: Session, query: str, area: str) -> tuple[list[DiscoveredRecipe], bool]:
    """(results, live). When TheMealDB is down, matching recipes we already have are returned."""
    try:
        cards = themealdb.find_meals(db, query, area)
    except UpstreamUnavailable:
        saved = _from_catalogue(db, query)
        if not saved:
            raise
        return saved, False
    known = recipes.by_keys(db, [PREFIX + card["external_id"] for card in cards])
    found = []
    for card in cards:
        recipe = known.get(PREFIX + card["external_id"])
        found.append(
            DiscoveredRecipe(
                external_id=card["external_id"],
                title=card["title"],
                image_url=card["image_url"],
                saved_recipe_id=recipe.id if recipe else None,
            )
        )
    return found, True


def save(db: Session, external_id: str) -> Recipe:
    key = PREFIX + external_id
    if existing := recipes.by_keys(db, [key]).get(key):
        return existing
    record = themealdb.get_meal(db, external_id)
    if record is None:
        raise NotFound("TheMealDB doesn't have this recipe any more.")
    recipe = build_recipe(record, foods.shared(db))
    db.add(recipe)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()  # someone saved it at the same moment
        return recipes.by_keys(db, [key])[key]
    return recipe
