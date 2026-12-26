import uuid
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from sqlalchemy import select, update

from app.core.config import get_settings
from app.core.errors import DomainError, UpstreamUnavailable
from app.integrations import client as http
from app.integrations import open_food_facts, themealdb, usda
from app.integrations.themealdb.meals import split_steps
from app.models import ExternalCache, Food, Recipe
from app.services.recipes.measures import per_serving, to_grams

NUTELLA = "3017624010701"
PRODUCT = {
    "code": NUTELLA, "product_name": "Nutella", "brands": "Ferrero",
    "image_front_url": "https://images.openfoodfacts.org/images/products/front.jpg",
    "ingredients_text": "sugar, palm oil, hazelnuts, skimmed milk powder, emulsifier",
    "allergens_tags": ["en:nuts"], "traces_tags": ["en:soybeans"],
    "nutriments": {"energy-kcal_100g": 539, "proteins_100g": "6.3", "fat_100g": 3000},
}  # fmt: skip
MEAL = {
    "idMeal": "52771", "strMeal": "Arrabiata Penne", "strCategory": "Vegetarian",
    "strArea": "Italian", "strMealThumb": "https://www.themealdb.com/images/a.jpg",
    "strInstructions": "Boil the water.\r\nSTEP 2\r\n2. Cook the pasta.",
    "strIngredient1": "penne rigate", "strMeasure1": "1 pound",
    "strIngredient2": "Garlic", "strMeasure2": "4 cloves",
    "strIngredient3": "Water", "strMeasure3": "1 litre",
    "strIngredient4": "Fresh Basil", "strMeasure4": "1 bunch",
    "strIngredient20": "Olive Oil", "strMeasure20": "2 tbsp",
}  # fmt: skip
LENTILS = {
    "fdcId": 172420, "description": "Lentils, raw", "foodCategory": "Legumes",
    "foodNutrients": [{"nutrientId": 1008, "value": 352}, {"nutrientId": 1003, "value": 24.6}],
}  # fmt: skip


def fake_services(request: httpx.Request) -> httpx.Response:
    path, query = request.url.path, request.url.params
    if path.startswith("/api/v2/product/"):
        found = NUTELLA in path
        return httpx.Response(200 if found else 404, json={"product": PRODUCT} if found else {})
    if path == "/cgi/search.pl":
        return httpx.Response(200, json={"products": [PRODUCT]})
    if path == "/fdc/v1/foods/search":
        return httpx.Response(200, json={"foods": [LENTILS]})
    if path.startswith("/fdc/v1/food/"):
        nested = [{"nutrient": {"id": 1008}, "amount": 352}]
        return httpx.Response(200, json=LENTILS | {"foodNutrients": nested})
    if path.endswith("/lookup.php"):
        if query["i"] == "52772":
            other = MEAL | {"idMeal": "52772", "strIngredient5": "Mystery Paste"}
            return httpx.Response(200, json={"meals": [other]})
        return httpx.Response(200, json={"meals": [MEAL] if query["i"] == "52771" else None})
    if path.endswith(("/search.php", "/filter.php")):
        return httpx.Response(200, json={"meals": [MEAL]})
    raise AssertionError(f"unexpected request {request.url}")


pytestmark = pytest.mark.usefixtures("clean_cache")


def age_cache(db):
    old = datetime.now(UTC) - timedelta(days=60)
    db.execute(update(ExternalCache).values(updated_at=old))
    db.commit()


def test_cache_then_stale_then_unavailable(db, upstream):
    calls = upstream(fake_services)
    assert open_food_facts.get_product(db, NUTELLA)["name"] == "Nutella"
    open_food_facts.get_product(db, NUTELLA)
    assert len(calls) == 1

    age_cache(db)
    upstream(lambda request: httpx.Response(503))
    calls.clear()
    for _ in range(3):  # stale data is served, and the broken service is asked only once
        assert open_food_facts.get_product(db, NUTELLA)["name"] == "Nutella"
    assert len(calls) == 1
    with pytest.raises(UpstreamUnavailable):
        open_food_facts.get_product(db, "12345678")
    assert len(calls) == 1


@pytest.mark.parametrize(
    "answer",
    [
        httpx.Response(200, text="<html>busy</html>"),
        httpx.Response(200, json={"unexpected": True}),
        httpx.Response(302, headers={"location": "https://evil.example/"}),
        httpx.Response(429),
    ],
)
def test_bad_answers_are_not_cached(answer, db, upstream):
    upstream(lambda request: answer)
    with pytest.raises(UpstreamUnavailable):
        themealdb.find_meals(db, "pasta", "")
    assert db.scalar(select(ExternalCache.id)) is None


def test_timeout_becomes_unavailable(make_user, upstream):
    client, _ = make_user()

    def slow(request):
        raise httpx.ReadTimeout("slow", request=request)

    upstream(slow)
    response = client.get("/api/nutrition/products/12345678")
    assert response.status_code == 503 and "try again" in response.json()["detail"].lower()


def test_product_search_uses_the_second_index(db, upstream):
    def handler(request):
        if request.url.host == "search.openfoodfacts.org":
            return httpx.Response(200, json={"hits": [PRODUCT | {"brands": ["xx:Ferrero"]}]})
        return httpx.Response(503)

    upstream(handler)
    assert open_food_facts.search_products(db, "spread")[0]["brand"] == "Ferrero"


def test_product_allergens(make_user, upstream):
    client, _ = make_user(allergies=[{"allergen": "milk", "kind": "allergy"}])
    upstream(fake_services)
    product = client.get(f"/api/nutrition/products/{NUTELLA}").json()
    # Milk appears only in the ingredient text; soy only as a trace.
    assert product["allergens"] == ["milk", "nuts", "soy"]
    assert "Contains milk (allergy)" in product["blocked_by"]
    assert product["per_100g"]["fat_g"] is None  # 3000 g per 100 g is not a value
    assert product["per_100g"]["fiber_g"] is None
    assert client.get("/api/nutrition/products/99999999").status_code == 404


@pytest.mark.parametrize(
    "gap",
    [{"allergens_tags": []}, {"allergens_tags": None}, {"ingredients_text": ""},
     {"traces_tags": ["fr:inconnu"]}],
)  # fmt: skip
def test_products_without_full_data_are_unconfirmed(gap, db, upstream):
    raw = PRODUCT | gap
    upstream(lambda request: httpx.Response(200, json={"product": raw}))
    assert open_food_facts.get_product(db, NUTELLA)["allergens_verified"] is False


def test_saved_products_are_private(db, make_user, upstream):
    upstream(fake_services)
    owner, ctx = make_user()
    stranger, _ = make_user()
    saved = owner.post(f"/api/nutrition/products/{NUTELLA}")
    assert saved.status_code == 201
    again = owner.post(f"/api/nutrition/products/{NUTELLA}")
    assert again.json()["id"] == saved.json()["id"]
    assert owner.get("/api/nutrition/foods?q=nutella").json()
    assert stranger.get("/api/nutrition/foods?q=nutella").json() == []
    assert db.get(Food, uuid.UUID(saved.json()["id"])).owner_id == ctx.user.id


def test_ids_must_be_digits(db, upstream):
    calls = upstream(fake_services)
    for barcode in ("123", "1234567a", "../../../x", "１２３４５６７８"):
        with pytest.raises(DomainError):
            open_food_facts.get_product(db, barcode)
    with pytest.raises(DomainError):
        themealdb.get_meal(db, "1&x=2")
    assert calls == []


def test_usda_key_is_required_and_stays_in_the_header(db, upstream, monkeypatch, caplog):
    monkeypatch.setattr(get_settings(), "usda_api_key", "")
    with pytest.raises(UpstreamUnavailable, match="API key"):
        usda.search_foods(db, "lentils")
    monkeypatch.setattr(get_settings(), "usda_api_key", "top-secret")
    calls = upstream(fake_services)
    found = usda.search_foods(db, "  LENTILS ")
    assert found[0]["per_100g"] == {
        "energy_kcal": 352, "protein_g": 24.6, "carbs_g": None, "fat_g": None, "fiber_g": None
    }  # fmt: skip
    assert calls[0].headers["x-api-key"] == "top-secret"
    assert "top-secret" not in str(calls[0].url)
    upstream(lambda request: httpx.Response(500))
    with caplog.at_level("DEBUG"), pytest.raises(UpstreamUnavailable) as error:
        usda.search_foods(db, "beans")
    assert "top-secret" not in caplog.text + str(error.value)


def test_nothing_about_the_user_is_sent(make_user, upstream):
    client, ctx = make_user(allergies=[{"allergen": "milk", "kind": "allergy"}])
    calls = upstream(fake_services)
    client.get("/api/nutrition/products?q=spread")
    client.get("/api/recipes/discover?q=pasta")
    assert len(calls) == 2
    for request in calls:
        sent = f"{request.url} {request.headers} {request.content}"
        for private in (ctx.user.email, str(ctx.user.id), "Giulia", "milk", "fp_access"):
            assert private not in sent


def test_discover_and_import(db, make_user, upstream):
    client, _ = make_user()
    allergic, _ = make_user(allergies=[{"allergen": "lupin", "kind": "allergy"}])
    upstream(fake_services)
    found = client.get("/api/recipes/discover?area=Italian")
    assert found.headers["x-recipe-source"] == "themealdb"
    assert found.json()[0]["saved_recipe_id"] is None

    saved = client.post("/api/recipes/discover/52771")
    assert saved.status_code == 201
    recipe = saved.json()
    assert client.post("/api/recipes/discover/52771").json()["id"] == recipe["id"]
    assert client.get("/api/recipes/discover").json()[0]["saved_recipe_id"] == recipe["id"]
    assert [(i["name"], i["grams"]) for i in recipe["ingredients"]] == [
        ("Durum wheat pasta", 113.4), ("Garlic", 3.0), ("Water", None), ("Fresh basil", None),
        ("Extra virgin olive oil", 6.8),
    ]  # fmt: skip
    assert "4 (assumed)" in recipe["ingredients"][0]["measure"]
    assert recipe["steps"] == ["Boil the water.", "Cook the pasta."]
    assert recipe["prep_minutes"] is None and recipe["total_minutes"] is None
    assert recipe["nutrition"]["basis"] == "partial"
    assert db.get(Recipe, uuid.UUID(recipe["id"])).fully_mapped is True
    assert allergic.get(f"/api/recipes/{recipe['id']}").json()["blocked_by"] == []

    mystery = allergic.post("/api/recipes/discover/52772").json()
    assert mystery["blocked_by"] == ["Allergens not confirmed: Mystery Paste"]
    assert client.post("/api/recipes/discover/1").status_code == 404


def test_catalogue_stands_in_when_the_source_is_down(make_user):
    client, _ = make_user()
    found = client.get("/api/recipes/discover?q=risotto")
    assert found.headers["x-recipe-source"] == "catalogue"
    assert found.json() and all(row["saved_recipe_id"] for row in found.json())
    assert client.get("/api/recipes/discover?q=zzzz").status_code == 503


@pytest.mark.parametrize(
    ("url", "allowed"),
    [
        ("https://www.themealdb.com/a.jpg", True), ("http://www.themealdb.com/a.jpg", False),
        ("https://evil.example/www.themealdb.com", False),
        ("https://www.themealdb.com@evil.example/a.jpg", False),
        ("https://www.themealdb.com.evil.example/a.jpg", False),
        ("javascript:alert(1)", False), ("https://[bad", False), (None, False),
    ],
)  # fmt: skip
def test_image_hosts(url, allowed):
    assert bool(http.https_image(url, themealdb.meals.IMAGE_HOSTS)) is allowed


def test_steps_without_line_breaks():
    assert split_steps("One. Two. Three.") == ["One. Two.", "Three."]


@pytest.mark.parametrize(
    ("measure", "food", "grams"),
    [
        ("200g", "pasta", 200), ("200 g/7oz", "pasta", 200), ("1.5 kg", "potato", 1500),
        ("2 lbs", "beef", 907.2), ("4 oz", "feta", 113.4), ("1 1/2 tbsp", "olive_oil", 20.25),
        ("½ tsp", "salt", 3), ("2 tablespoons", "honey", 42), ("250ml", "milk", 257.5),
        ("3 cloves", "garlic", 9), ("2", "egg", 100), ("1 medium", "onion", 110),
        # not reliable
        ("400g tin", "chickpeas", None), ("200g cooked", "rice", None), ("1 cup", "rice", None),
        ("2-3", "egg", None), ("1 large", "onion", None), ("2 tbsp", "basil", None),
        ("250ml", "flour", None), ("1", "chicken", None), ("to taste", "salt", None),
        ("handful", "spinach", None), ("1/0 tbsp", "honey", None), ("", "salt", None),
    ],
)  # fmt: skip
def test_measures(measure, food, grams, db):
    row = db.scalar(select(Food).where(Food.key == food))
    assert to_grams(measure, row) == (None if grams is None else pytest.approx(grams, rel=0.001))
    if grams:
        assert per_serving(measure, row) == pytest.approx(grams / 4, abs=0.06)
