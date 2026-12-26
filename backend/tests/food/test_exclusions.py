"""The expected foods are written out by hand, so a mistake in the engine or the seed shows up."""

from types import SimpleNamespace

import pytest

from app.seed.loader import parse_foods
from app.services.nutrition.exclusions import (
    UNCONFIRMED,
    Exclusions,
    Rules,
    infer_allergens,
    split_term,
)

FOODS = {
    food["key"]: SimpleNamespace(owner_id=None, allergens_verified=True, **food)
    for food in parse_foods()
}
MEAT = "chicken turkey beef_mince beef pork"
FISH = "salmon cod sea_bass tuna sardines anchovy"
SEAFOOD = f"{FISH} prawns squid"
CHEESE = "parmesan mozzarella ricotta feta cottage_cheese"
DAIRY = f"greek_yogurt milk kefir {CHEESE} dark_chocolate"
EGGS = "egg bread_gf"
WHEAT = "pasta pasta_wholewheat farro couscous bread_wholemeal bread flour soy_sauce"
NUTS = "almond_milk almonds walnuts hazelnuts pine_nuts pistachios almond_butter dark_chocolate"

ALLERGENS = {
    "gluten": f"{WHEAT} barley oats stock",
    "crustaceans": "prawns",
    "eggs": EGGS,
    "fish": FISH,
    "peanuts": "peanut_butter",
    "soy": "tofu tempeh edamame soy_yogurt soy_milk dark_chocolate tamari soy_sauce stock",
    "milk": DAIRY,
    "nuts": NUTS,
    "celery": "celery stock",
    "mustard": "mustard",
    "sesame": "sesame tahini hummus rice_cakes",
    "sulphites": "figs_dried raisins apricots_dried jam balsamic wine_vinegar",
    "lupin": "",
    "molluscs": "squid",
}
DIETS = {
    "omnivore": "",
    "pescatarian": MEAT,
    "vegetarian": f"{MEAT} {SEAFOOD} parmesan",
    "vegan": f"{MEAT} {SEAFOOD} {DAIRY} {EGGS} honey",
}
PEPPERS = "red_pepper paprika chili"
TERMS = {
    # English and Italian, singular and plural, any case and accents
    "mushrooms, MUSHROOM, funghi, Fungo, champignon": "mushrooms",
    "fish, pesce, Pesci, seafood": SEAFOOD,
    "dairy, latticini, milk, latte, lactose, lattosio, cow's milk": DAIRY,
    "gluten, glutine, celiachia": ALLERGENS["gluten"],
    "wheat, frumento, grano": WHEAT,
    "peanuts, peanut, arachidi, arachide": "peanut_butter",
    "nuts, frutta secca": f"{NUTS} peanut_butter",
    "tree nuts, frutta a guscio": NUTS,
    "egg, eggs, uova, uovo, raw eggs": EGGS,
    "pork, maiale": "pork",
    "beef, manzo": "beef beef_mince",
    "meat, carne": MEAT,
    "red meat, carne rossa": "beef beef_mince pork",
    "crostacei, crustaceans, gamberi, shrimps, prawns": "prawns",
    "shellfish, frutti di mare": "prawns squid",
    "molluschi": "squid",
    "alici, acciughe, anchovies": "anchovy",
    "cheese, formaggi": CHEESE,
    "yogurt, yoghurt": "greek_yogurt soy_yogurt",
    "honey, miele": "honey",
    "sedano, celery": "celery stock",
    "senape": "mustard",
    "soia, soya": ALLERGENS["soy"],
    "coconut, cocco": "coconut_milk",
    "peperoni, bell peppers": PEPPERS,
    "peach, pesca, pesche": "peach",
    "aubergine, eggplant, melanzana": "aubergine",
    "strawberry, fragole": "strawberries jam",
    # components hidden inside other foods
    "chickpeas, ceci": "chickpeas hummus",
    "tahini, tahina": "tahini hummus",
    "sesame, sesamo": ALLERGENS["sesame"],
    "garlic, aglio": "garlic hummus",
    "onion, cipolle": "onion stock",
    "carrots, carota": "carrot stock",
    "tomatoes, pomodoro": "tomato tomato_passata tomato_paste stock",
    "grapes, uva": "grapes raisins balsamic wine_vinegar",
    "corn, mais": "sweetcorn polenta pasta_gf",
    "almonds": "almonds almond_milk almond_butter",
    "cocoa": "cocoa dark_chocolate",
    # words that only look alike
    "olives, olive": "olives",
    "olive oil, olio d'oliva, olio di oliva": "olive_oil hummus",
    "potatoes, patate": "potato",
    "noci, walnut": "walnuts",
    "nutmeg, noce moscata": "",
    "butter, burro": "",
    # several in one go
    "no fish or eggs": f"{SEAFOOD} {EGGS}",
}


def blocked(**rules) -> set[str]:
    engine = Exclusions(Rules(**rules), FOODS)
    return {key for key, food in FOODS.items() if engine.food(food)}


def imported(name, *contains, verified=True, allergens=(), tags=()):
    return SimpleNamespace(
        key=f"off-{name}", owner_id="someone", name=name, name_it="", category="other",
        allergens=list(allergens), allergens_verified=verified, tags=list(tags),
        contains=list(contains), aliases=[],
    )  # fmt: skip


@pytest.mark.parametrize("allergen", ALLERGENS)
@pytest.mark.parametrize("kind", ["allergy", "intolerance"])
def test_every_allergen(allergen, kind):
    assert blocked(allergies={allergen: kind}) == set(ALLERGENS[allergen].split())


@pytest.mark.parametrize("allergen", ALLERGENS)
def test_seed_allergens_reach_the_engine(allergen):
    declared = {key for key, food in FOODS.items() if allergen in food.allergens}
    assert declared <= blocked(allergies={allergen: "allergy"})


@pytest.mark.parametrize("diet", DIETS)
def test_every_diet(diet):
    assert blocked(diet=diet) == set(DIETS[diet].split())


@pytest.mark.parametrize("terms", TERMS)
def test_terms(terms):
    for term in terms.split(", "):
        assert blocked(terms=(term,)) == set(TERMS[terms].split()), term


def test_rules_add_up_and_explain_themselves():
    engine = Exclusions(Rules("vegan", {"sesame": "allergy"}, ("ceci",)), FOODS)
    assert engine.food(FOODS["hummus"]) == ["Contains sesame (allergy)", "You exclude ceci"]
    assert engine.food(FOODS["egg"]) == ["Not vegan"]


def test_nested_components_and_cycles():
    foods = {
        "outer": imported("Sauce", "middle"),
        "middle": imported("Base", "inner"),
        "inner": imported("Hidden", "outer", allergens=["celery"]),
    }
    engine = Exclusions(Rules(allergies={"celery": "allergy"}), foods)
    assert engine.food(foods["outer"]) == ["Contains celery (allergy)"]


@pytest.mark.parametrize("allergen", ALLERGENS)
def test_unconfirmed_allergens_block_for_any_allergy(allergen):
    product = imported("Plain crackers", verified=False)
    assert UNCONFIRMED in Exclusions(Rules(allergies={allergen: "intolerance"}), {}).food(product)
    assert Exclusions(Rules(), {}).food(product) == []


@pytest.mark.parametrize(
    ("allergen", "ingredient"),
    [
        ("milk", "skimmed milk powder"), ("milk", "siero di latte"), ("milk", "burro"),
        ("gluten", "farina di frumento"), ("gluten", "barley malt"), ("eggs", "albume"),
        ("eggs", "mayonnaise"), ("fish", "acciughe"), ("fish", "Worcestershire sauce"),
        ("crustaceans", "gamberetti"), ("molluscs", "oyster sauce"), ("peanuts", "arachidi"),
        ("nuts", "nocciole"), ("nuts", "cashew nuts"), ("soy", "lecitina di soia"),
        ("celery", "sedano"), ("mustard", "semi di senape"), ("sesame", "tahini"),
        ("sulphites", "sodium metabisulphite"), ("lupin", "farina di lupini"),
    ],
)  # fmt: skip
def test_ingredient_text_overrules_an_incomplete_allergen_list(allergen, ingredient):
    product = imported("Snack", "salt", ingredient, allergens=["celery"] * (allergen != "celery"))
    assert Exclusions(Rules(allergies={allergen: "allergy"}), FOODS).food(product)


def test_lookalikes_in_imported_text():
    milk = Exclusions(Rules(allergies={"milk": "allergy"}), {})
    assert milk.food(imported("Bar", "coconut milk", "peanut butter", "cocoa butter")) == []
    assert milk.food(imported("Milk-free spread")) == []
    assert milk.food(imported("Milk-free spread", "whey powder"))
    eggs = Exclusions(Rules(terms=("eggs",)), {})
    assert eggs.food(imported("Eggplant dip", "egg plant")) == []
    assert eggs.food(imported("Eggs, free range"))
    nuts = Exclusions(Rules(terms=("nuts",)), {})
    assert nuts.food(imported("Spice", "nutmeg", "coconut")) == []


def test_diet_of_imported_foods():
    vegan = Exclusions(Rules("vegan"), {})
    assert vegan.food(imported("Jelly", "gelatin")) == ["Not vegan"]
    assert vegan.food(imported("Bar", tags=["diet_not_vegan"])) == ["Not vegan"]
    assert vegan.food(imported("Veggie sausage", tags=["diet_vegan"])) == []
    vegetarian = Exclusions(Rules("vegetarian"), {})
    assert vegetarian.food(imported("Ragù", "pancetta")) == ["Not vegetarian"]
    assert Exclusions(Rules("pescatarian"), {}).food(imported("Ragù", "carne bovina"))


def ingredient(food=None, label=""):
    return SimpleNamespace(food=food, label=label)


def test_unmapped_ingredients():
    items = [ingredient(FOODS["rice"]), ingredient(label="Porcini powder")]
    assert Exclusions(Rules(), FOODS).ingredients(items, False) == []
    assert Exclusions(Rules(terms=("funghi",)), FOODS).ingredients(items, False)
    assert Exclusions(Rules(allergies={"lupin": "allergy"}), FOODS).ingredients(items, False)
    assert Exclusions(Rules("vegan"), FOODS).ingredients([ingredient(label="Lardons")])
    # "peperoncino" is the Italian name of a food whose alias is "red chilli flakes"
    chilli = [ingredient(label="Red chilli flakes")]
    assert Exclusions(Rules(terms=("peperoncino",)), FOODS).ingredients(chilli)
    water = [ingredient(label="Water")]
    assert Exclusions(Rules(allergies={"milk": "allergy"}), FOODS).ingredients(water) == []


def test_a_recipe_marked_incomplete_is_blocked_for_allergies():
    recipe = SimpleNamespace(
        title="Pasta", fully_mapped=False, ingredients=[ingredient(FOODS["rice"])]
    )
    engine = Exclusions(Rules(allergies={"milk": "allergy"}), FOODS)
    assert engine.recipe(recipe) == [UNCONFIRMED]


def test_unknown_terms_are_reported():
    engine = Exclusions(Rules(terms=("mushroms", "funghi", "burro")), FOODS)
    assert engine.unknown_terms() == ["mushroms"]


def test_split_term():
    assert split_term("No fish, and raw eggs") == [("fish",), ("eggs",)]
    assert split_term("pane e pomodoro") == [("pane",), ("pomodoro",)]


def test_infer_allergens():
    assert infer_allergens("wheat flour, butter", declared_only=True) == {"gluten", "milk"}
    assert infer_allergens("coconut milk", declared_only=True) == set()
