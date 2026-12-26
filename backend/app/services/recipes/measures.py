"""Converts recipe measures to grams, but only when the answer is reliable."""

import re
from fractions import Fraction

from app.models import Food

ASSUMED_SERVINGS = 4
MASS = {
    "g": 1, "gram": 1, "gr": 1, "kg": 1000, "oz": 28.35, "ounce": 28.35, "lb": 453.6,
    "pound": 453.6,
}  # fmt: skip
SPOONS = {"tbsp": 1, "tbs": 1, "tblsp": 1, "tablespoon": 1, "tsp": 1 / 3, "teaspoon": 1 / 3}
# Grams in a level 15 ml tablespoon.
TABLESPOON = {
    "olive_oil": 13.5, "honey": 21, "maple_syrup": 20, "tomato_paste": 16, "soy_sauce": 18,
    "tamari": 18, "lemon": 15, "balsamic": 16, "wine_vinegar": 15, "milk": 15, "soy_milk": 15,
    "greek_yogurt": 17, "flour": 8, "cocoa": 5.5, "salt": 18, "sesame": 9, "mustard": 16,
    "peanut_butter": 16, "almond_butter": 16, "tahini": 15, "jam": 20, "parmesan": 5,
    "capers": 8.6, "chia": 10, "flaxseed": 7, "cumin": 6, "cinnamon": 7.8, "paprika": 6.8,
    "turmeric": 9.4, "black_pepper": 6.9, "oregano": 3, "coconut_milk": 15,
}  # fmt: skip
# Kitchen liquids close enough to these densities (g per ml).
DENSITY = {
    "milk": 1.03, "soy_milk": 1.02, "almond_milk": 1.01, "kefir": 1.03, "coconut_milk": 0.97,
    "olive_oil": 0.91, "stock": 1.0, "tomato_passata": 1.04, "lemon": 1.03, "soy_sauce": 1.16,
    "balsamic": 1.06, "wine_vinegar": 1.01,
}  # fmt: skip
VULGAR = {"¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8"}
AMOUNT = re.compile(r"^(\d+\s+\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)?)\s*")
# The stated weight may be cooked, undrained or approximate in a way we cannot undo.
UNSURE = re.compile(r"\b(tins?|cans?|jars?|cooked|pack|packets?|x|to|or)\b|\d\s*[-–]\s*\d|\+")


def _amount(text: str) -> float:
    text = text.replace(",", ".")
    return float(sum((Fraction(part) for part in text.split()), Fraction(0)))


def to_grams(measure: str, food: Food) -> float | None:
    """Grams in the whole recipe, or None when the measure does not say."""
    text = measure.lower().strip()
    for symbol, plain in VULGAR.items():
        text = text.replace(symbol, f" {plain}")
    text = " ".join(text.replace("⁄", "/").split())
    found = AMOUNT.match(text)
    if not found or UNSURE.search(text):
        return None
    try:
        amount = _amount(found.group(1))
    except ZeroDivisionError:
        return None
    if not 0 < amount <= 5000:
        return None
    rest = text[found.end() :].strip()
    word = re.match(r"[a-z]*", rest).group(0)
    unit = word if word in MASS or word in SPOONS else word.rstrip("s")
    if unit in MASS:
        return amount * MASS[unit]
    if unit == "ml":
        density = DENSITY.get(food.key)
        return amount * density if density else None
    if unit in SPOONS:
        spoon = TABLESPOON.get(food.key)
        return amount * SPOONS[unit] * spoon if spoon and "heap" not in rest else None
    if food.unit_grams and food.unit_name and food.unit_name != "tbsp":
        names = {"medium", food.unit_name, food.unit_name.split()[-1]}
        names |= {f"{name}s" for name in names} | {f"{name}es" for name in names} | {""}
        if rest in names:
            return amount * food.unit_grams
    return None


def per_serving(measure: str, food: Food) -> float | None:
    grams = to_grams(measure, food)
    return None if grams is None else round(grams / ASSUMED_SERVINGS, 1)
