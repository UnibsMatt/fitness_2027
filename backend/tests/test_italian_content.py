"""The Italian catalogue must mirror the English seed files. No database needed."""

import json
import re
from collections import Counter
from pathlib import Path

import pytest

from app.seed.loader import parse_exercises, parse_recipes

LOCALES = Path(__file__).parents[1] / "app" / "locales"
# Names that Italian gym-goers say in English.
SAME_AS_ENGLISH = {
    "Goblet squat",
    "Leg press",
    "Dead bug",
    "Bird dog",
    "Pallof press",
    "Crunch",
    "Pike push-up",
    "Stair climber",
}

EXERCISE_FIELDS = ("name", "description", "technique", "caution")
RECIPE_FIELDS = ("steps", "make_ahead", "fresh_note")


def _load(filename: str) -> dict:
    return json.loads((LOCALES / filename).read_text(encoding="utf-8"))


def _numbers(text: str) -> Counter:
    return Counter(n.replace(",", ".") for n in re.findall(r"\d+(?:[.,]\d+)?", text))


CATALOGUES = [
    pytest.param(parse_exercises, "it_exercises.json", EXERCISE_FIELDS, id="exercises"),
    pytest.param(parse_recipes, "it_recipes.json", RECIPE_FIELDS, id="recipes"),
]


@pytest.mark.parametrize(("parse", "filename", "fields"), CATALOGUES)
def test_translation_mirrors_english(parse, filename, fields):
    english = {row["key"]: row for row in parse()}
    italian = _load(filename)
    assert set(italian) == set(english)

    for key, source in english.items():
        translated = italian[key]
        assert set(translated) == set(fields), key
        for field in fields:
            original, value = source[field], translated[field]
            if not original:
                assert value is None, (key, field)
                continue
            if isinstance(original, list):
                assert isinstance(value, list) and len(value) == len(original), (key, field)
                pairs = zip(original, value, strict=True)
            else:
                pairs = [(original, value)]
            for before, after in pairs:
                assert isinstance(after, str) and after.strip(), (key, field)
                assert _numbers(after) == _numbers(before), (key, field, after)
                if not (field == "name" and after in SAME_AS_ENGLISH):
                    assert after.casefold() != before.casefold(), (key, field, after)


def test_exercise_names_are_unique_and_short():
    names = [item["name"].casefold() for item in _load("it_exercises.json").values()]
    assert len(names) == len(set(names))
    assert all(len(name) <= 60 for name in names)
