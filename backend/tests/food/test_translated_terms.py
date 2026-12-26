"""Imported recipes are in English, so an Italian exclusion must catch the English name too."""

from types import SimpleNamespace

import pytest

from app.seed.loader import parse_foods
from app.services.nutrition.exclusions import Exclusions, Rules
from app.services.nutrition.vocabulary import SAME_FOOD

CATALOGUE = {
    food["key"]: SimpleNamespace(owner_id=None, allergens_verified=True, **food)
    for food in parse_foods()
}


def excluded(term: str, ingredient: str) -> bool:
    return bool(Exclusions(Rules(terms=(term,)), CATALOGUE).text(ingredient))


@pytest.mark.parametrize("names", SAME_FOOD, ids=lambda names: names[0])
def test_every_name_of_a_food_excludes_the_others(names):
    for term in names:
        for ingredient in names:
            assert excluded(term, ingredient), (term, ingredient)
            assert excluded(term, f"Chopped {ingredient}"), (term, ingredient)


def test_words_that_only_look_alike_are_allowed():
    assert not excluded("rognone", "Kidney beans")
    assert not excluded("prugna", "Chopped plum tomatoes")
    assert not excluded("castagne", "Water chestnuts")
    assert not excluded("pesca", "White fish")
    assert not excluded("salmone", "Chicken breast")
