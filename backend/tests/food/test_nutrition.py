from types import SimpleNamespace

from app.services.nutrition import nutrition

RICE = {"energy_kcal": 360, "protein_g": 7, "carbs_g": 79, "fat_g": 0.6, "fiber_g": None}
OIL = {"energy_kcal": 884, "protein_g": 0, "carbs_g": 0, "fat_g": 100, "fiber_g": 0}


def item(nutrients, grams, label=""):
    food = None if nutrients is None else SimpleNamespace(nutrients=nutrients)
    return SimpleNamespace(food=food, grams=grams, label=label)


def test_sums_per_100g_values():
    result = nutrition.of_ingredients([item(OIL, 10), item(RICE | {"fiber_g": 1}, 50)], True)
    assert (result.energy_kcal, result.fat_g, result.fiber_g) == (268, 10.3, 0.5)
    assert result.basis == "estimated"


def test_unknown_values_stay_unknown():
    assert nutrition.of_ingredients([item(RICE, 50)], True).fiber_g is None
    for unknown in (item(RICE, 50), item(OIL, None), item(None, 30, "Mystery")):
        assert nutrition.of_ingredients([item(OIL, 10), unknown], True).basis == "partial"
    assert nutrition.of_ingredients([item(None, 30, "Mystery")], True).basis == "unavailable"
    assert nutrition.of_ingredients([], True).basis == "unavailable"


def test_water_counts_as_nothing():
    assert nutrition.of_ingredients([item(OIL, 10), item(None, None, "Water")], True).basis == (
        "estimated"
    )


def test_hidden_energy():
    hidden = nutrition.of_ingredients([item(OIL, 10)], False)
    assert hidden.energy_kcal is None and hidden.fat_g == 10
    assert nutrition.per_100g(OIL, False).energy_kcal is None
    assert nutrition.total([hidden, hidden], False).fat_g == 20


def test_a_day_with_an_open_meal_is_partial():
    known = nutrition.of_ingredients([item(OIL, 10)], True)
    assert nutrition.total([known, nutrition.of_ingredients([], True)], True).basis == "partial"
