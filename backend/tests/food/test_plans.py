from collections import Counter
from datetime import timedelta

import pytest
from sqlalchemy import delete, func, select

from app.models import (
    Food,
    FoodAllergy,
    FoodExclusion,
    Meal,
    MealPlan,
    MealPlanDay,
    Recipe,
    RecipeIngredient,
    Workout,
)
from app.services.nutrition import planner, presenter, timing
from tests.food.test_exclusions import ALLERGENS, DIETS, TERMS

MAINS = ("lunch", "dinner")


def meals_of(plan):
    return [(day.day, meal) for day in plan.days for meal in day.meals]


def foods_in(meal):
    return {item.food.key for item in meal.ingredients}


def set_rules(db, ctx, allergies=(), terms=()):
    for model in (FoodAllergy, FoodExclusion):
        db.execute(delete(model).where(model.user_id == ctx.user.id))
    db.add_all(FoodAllergy(user_id=ctx.user.id, allergen=a) for a in allergies)
    db.add_all(FoodExclusion(user_id=ctx.user.id, term=t) for t in terms)
    db.commit()


@pytest.mark.parametrize("diet", DIETS)
def test_no_plan_contains_a_blocked_food(diet, db, make_user, next_week):
    """Every allergen with every diet, against the hand-written lists."""
    _, ctx = make_user(diet=diet, max_prep_minutes=30)
    for allergen, foods in ALLERGENS.items():
        set_rules(db, ctx, [allergen], ["mushrooms"])
        plan = planner.ensure_plan(db, ctx, next_week(ctx), regenerate=True)
        forbidden = set(foods.split()) | set(DIETS[diet].split()) | {"mushrooms"}
        meals = meals_of(plan)
        assert len(meals) == 35
        for day, meal in meals:
            assert meal.recipe, f"nothing for {diet}, {allergen}: {day} {meal.slot}"
            assert not foods_in(meal) & forbidden, (diet, allergen, meal.recipe.title)
        check_day_totals(plan)


def check_day_totals(plan):
    """No calorie target exists, so standard portions themselves have to be adequate."""
    for day in plan.days:
        items = [item for meal in day.meals for item in meal.ingredients]
        energy, protein = (
            sum((item.food.nutrients[name] or 0) * item.grams / 100 for item in items)
            for name in ("energy_kcal", "protein_g")
        )
        assert 1700 <= energy <= 2600
        assert protein >= 55


@pytest.mark.parametrize("terms", ["chickpeas, ceci", "garlic, aglio", "grapes, uva", "corn, mais"])
def test_hidden_components_stay_out_of_plans(terms, db, make_user, next_week):
    _, ctx = make_user()
    set_rules(db, ctx, terms=terms.split(", "))
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    for _, meal in meals_of(plan):
        assert not foods_in(meal) & set(TERMS[terms].split())


@pytest.mark.parametrize("diet", ["omnivore", "pescatarian", "vegetarian"])
def test_variety_balance_and_time(diet, db, make_user, next_week):
    client, ctx = make_user(diet=diet)
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    meals = meals_of(plan)
    uses = Counter(meal.recipe_id for _, meal in meals)
    assert max(uses.values()) <= 3
    by_day = {day.day: {meal.recipe_id for meal in day.meals} for day in plan.days}
    for day, ids in by_day.items():
        assert len(ids) == 5
        assert not ids & by_day.get(day + timedelta(days=1), set())
    mains = [meal for _, meal in meals if meal.slot in MAINS]
    tags = [{t for i in meal.ingredients for t in i.food.tags} for meal in mains]
    if diet != "vegetarian":
        assert sum("fish" in t for t in tags) >= 2
    assert sum("legume" in meal.recipe.tags for meal in mains) >= 3
    assert sum("red_meat" in t for t in tags) <= 2
    assert all(timing.fits(m.recipe, day, plan.week_start, ctx.profile) for day, m in meals)
    shown = client.get("/api/meal-plans", params={"week": str(plan.week_start)}).json()
    assert shown["notes"] == []


def test_same_inputs_give_the_same_plan(db, make_user, next_week):
    _, ctx = make_user()
    first = [m.recipe_id for _, m in meals_of(planner.ensure_plan(db, ctx, next_week(ctx)))]
    db.execute(delete(MealPlan).where(MealPlan.user_id == ctx.user.id))
    db.commit()
    db.expunge_all()
    again = [m.recipe_id for _, m in meals_of(planner.ensure_plan(db, ctx, next_week(ctx)))]
    assert first == again


def test_portions_scale_up_and_never_down(db, make_user, next_week):
    _, ctx = make_user(portion_scale=1.5)
    for _, meal in meals_of(planner.ensure_plan(db, ctx, next_week(ctx))):
        for own, standard in zip(meal.ingredients, meal.recipe.ingredients, strict=True):
            assert own.grams == pytest.approx(standard.grams * 1.5, abs=0.06)


def test_regenerating_keeps_completed_and_past_meals(db, make_user, next_week):
    _, ctx = make_user()
    week = next_week(ctx)
    plan = planner.ensure_plan(db, ctx, week)
    done = plan.days[4].meals[2]
    done.completed = True
    db.commit()
    before = {meal.id: meal.recipe_id for _, meal in meals_of(plan)}
    midweek = type(ctx)(ctx.user, ctx.profile, ctx.policy, week + timedelta(days=2))
    plan = planner.ensure_plan(db, midweek, week, regenerate=True)
    changed = {meal.id for _, meal in meals_of(plan) if before[meal.id] != meal.recipe_id}
    kept = {m.id for day in plan.days[:2] for m in day.meals} | {done.id}
    assert not changed & kept
    assert len(changed) >= 15


def test_nothing_safe_leaves_the_meal_open_and_says_so(make_user, next_week):
    client, ctx = make_user(exclusions=["fruit", "vegetables", "cereals", "dairy", "soy"])
    body = {"week": str(next_week(ctx))}
    plan = client.post("/api/meal-plans", json=body).json()
    meals = [meal for day in plan["days"] for meal in day["meals"]]
    assert len(meals) == 35
    empty = [meal for meal in meals if meal["recipe"] is None]
    assert empty
    assert all(meal["nutrition"]["basis"] == "unavailable" for meal in empty)
    assert any("left it open" in note for note in plan["notes"])
    refused = client.patch(f"/api/meal-plans/meals/{empty[0]['id']}", json={"completed": True})
    assert refused.status_code == 400


def test_changing_the_rules_replaces_upcoming_meals(db, make_user, next_week):
    client, ctx = make_user()
    week = next_week(ctx)
    plan = planner.ensure_plan(db, ctx, week)
    done = next(m for _, m in meals_of(plan) if foods_in(m) & set(ALLERGENS["gluten"].split()))
    done.completed = True
    db.commit()
    before = {str(m.id): (str(m.recipe_id), foods_in(m)) for _, m in meals_of(plan)}
    rules = {"exclusions": ["ceci"], "allergies": [{"allergen": "gluten", "kind": "allergy"}]}
    assert client.put("/api/profile/exclusions", json=rules).status_code == 200
    forbidden = set(ALLERGENS["gluten"].split()) | {"chickpeas", "hummus"}
    after = client.get("/api/meal-plans", params={"week": str(week)}).json()
    keys = {str(food.id): food.key for food in db.scalars(select(Food))}
    for meal in (meal for day in after["days"] for meal in day["meals"]):
        recipe_id, foods = before[meal["id"]]
        if meal["id"] == str(done.id) or not foods & forbidden:
            assert meal["recipe"]["id"] == recipe_id
        else:
            assert not {keys[i["food_id"]] for i in meal["ingredients"]} & forbidden
    assert any("read the label" in note for note in after["notes"])


def test_changing_the_diet_replaces_upcoming_meals(db, make_user, next_week):
    from tests.conftest import PROFILE

    client, ctx = make_user()
    planner.ensure_plan(db, ctx, next_week(ctx))
    assert client.put("/api/profile", json=PROFILE | {"diet": "vegan"}).status_code == 200
    db.expire_all()
    for _, meal in meals_of(planner.ensure_plan(db, ctx, next_week(ctx))):
        assert not foods_in(meal) & set(DIETS["vegan"].split())


def test_every_way_into_a_meal_is_checked(db, make_user, next_week):
    client, ctx = make_user(allergies=[{"allergen": "milk", "kind": "allergy"}])
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    meal = plan.days[0].meals[2]
    base = f"/api/meal-plans/meals/{meal.id}"
    everything = client.get("/api/recipes", params={"include_blocked": True}).json()
    unsafe = next(r for r in everything if any("milk" in why for why in r["blocked_by"]))
    assert unsafe["id"] not in {r["id"] for r in client.get("/api/recipes").json()}
    refused = client.put(f"{base}/recipe", json={"recipe_id": unsafe["id"]})
    assert refused.status_code == 400 and "milk" in refused.json()["detail"]

    milk = db.scalar(select(Food).where(Food.key == "milk"))
    item = f"{base}/ingredients/{meal.ingredients[0].id}"
    assert client.put(item, json={"food_id": str(milk.id)}).status_code == 400

    private = Food(
        key=f"off-1-{ctx.user.id.hex}", owner_id=ctx.user.id, name="Crackers", category="other",
        allergens=[], allergens_verified=False, nutrients={},
    )  # fmt: skip
    db.add(private)
    db.commit()
    refused = client.put(item, json={"food_id": str(private.id)})
    assert refused.status_code == 400 and "not confirmed" in refused.json()["detail"]
    db.expire_all()
    assert not foods_in(meal) & set(ALLERGENS["milk"].split())


def test_meals_and_foods_of_others_are_invisible(db, make_user, next_week):
    _, owner = make_user()
    stranger, _ = make_user()
    meal = planner.ensure_plan(db, owner, next_week(owner)).days[0].meals[0]
    base = f"/api/meal-plans/meals/{meal.id}"
    item = f"{base}/ingredients/{meal.ingredients[0].id}"
    assert stranger.get(base).status_code == 404
    assert stranger.patch(base, json={"completed": True}).status_code == 404
    assert stranger.put(f"{base}/recipe", json={"recipe_id": None}).status_code == 404
    assert stranger.put(item, json={"grams": 10}).status_code == 404


def test_editing_a_meal(db, make_user, next_week):
    client, ctx = make_user()
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    meal = plan.days[1].meals[4]
    base = f"/api/meal-plans/meals/{meal.id}"
    seen = {str(meal.recipe_id)}
    for _ in range(5):
        seen.add(client.put(f"{base}/recipe", json={"recipe_id": None}).json()["recipe"]["id"])
    assert len(seen) == 6

    detail = client.get(base).json()
    options = detail["full_recipe"]["substitutes"]
    item = next(i for i in detail["ingredients"] if i["id"] in options)
    swap = options[item["id"]][0]
    path = f"{base}/ingredients/{item['id']}"
    changed = client.put(path, json={"food_id": swap["food_id"], "grams": 77}).json()
    now = next(i for i in changed["ingredients"] if i["id"] == item["id"])
    assert (now["name"], now["grams"], changed["customized"]) == (swap["name"], 77, True)
    # The shared recipe is untouched.
    recipe = client.get(f"/api/recipes/{changed['recipe']['id']}").json()
    assert [i["name"] for i in recipe["ingredients"]] == [i["name"] for i in detail["ingredients"]]

    assert client.patch(base, json={"completed": True}).json()["completed"] is True
    assert client.put(f"{base}/recipe", json={"recipe_id": None}).status_code == 409
    assert client.put(path, json={"grams": 50}).status_code == 409


def test_only_reasonable_weeks_can_be_planned(make_user):
    client, ctx = make_user()
    for days in (-7, 100):
        body = {"week": str(ctx.today + timedelta(days=days))}
        assert client.post("/api/meal-plans", json=body).status_code == 400
    assert client.get("/api/meal-plans", params={"week": str(ctx.today)}).json() is None


def test_adherence_and_day_view(db, make_user, next_week):
    _, ctx = make_user()
    week = next_week(ctx)
    assert presenter.adherence(db, ctx.user.id, week, week) is None
    assert presenter.meals_for_day(db, ctx, week) == ([], None)
    plan = planner.ensure_plan(db, ctx, week)
    for meal in plan.days[0].meals[:3]:
        meal.completed = True
    db.commit()
    assert presenter.adherence(db, ctx.user.id, week, week) == 0.6
    assert presenter.adherence(db, ctx.user.id, week, week + timedelta(days=6)) == 0.086
    meals, nutrition = presenter.meals_for_day(db, ctx, week)
    assert [m.slot for m in meals] == list(planner.SLOTS)
    assert nutrition.protein_g == pytest.approx(sum(m.nutrition.protein_g for m in meals), abs=0.3)


def test_imports_join_automatic_plans_only_when_complete(db, make_user, next_week):
    _, ctx = make_user()
    rice = db.scalar(select(Food).where(Food.key == "rice"))

    def add(key, grams, mapped):
        recipe = Recipe(
            key=key, title=key, slots=["lunch"], steps=[], source="themealdb", fully_mapped=mapped,
            ingredients=[RecipeIngredient(position=0, food=rice, grams=grams)],
        )  # fmt: skip
        db.add(recipe)
        return recipe

    whole, unweighed, unmapped = add("a", 80, True), add("b", None, True), add("c", 80, False)
    db.flush()
    try:
        from app.services.nutrition.rules import exclusions_for

        chooser = planner.Chooser(db, ctx, exclusions_for(db, ctx), next_week(ctx))
        assert whole.id in chooser.candidates
        assert unweighed.id not in chooser.candidates
        assert unmapped.id not in chooser.candidates
    finally:
        db.rollback()


def test_training_days_come_from_workouts(db, make_user, next_week):
    client, ctx = make_user()
    week = next_week(ctx)
    planner.ensure_plan(db, ctx, week)
    query = select(func.count()).select_from(Workout).where(Workout.user_id == ctx.user.id)
    planned = set(db.scalars(select(Workout.scheduled_on).where(Workout.user_id == ctx.user.id)))
    shown = client.get("/api/meal-plans", params={"week": str(week)}).json()
    marked = {day["date"] for day in shown["days"] if day["is_training_day"]}
    assert marked == {str(d) for d in planned if week <= d <= week + timedelta(days=6)}
    assert db.scalar(query) == len(planned)


def test_one_plan_per_week(db, make_user, next_week):
    _, ctx = make_user()
    first = planner.ensure_plan(db, ctx, next_week(ctx) + timedelta(days=3))
    assert planner.ensure_plan(db, ctx, next_week(ctx)).id == first.id
    counted = select(func.count(Meal.id)).join(MealPlanDay).where(MealPlanDay.plan_id == first.id)
    assert db.scalar(counted) == 35


def test_minors_never_see_energy(db, make_user, next_week, upstream, clean_cache, monkeypatch):
    from app.core.config import get_settings
    from tests.conftest import birthday
    from tests.food.test_integrations import NUTELLA, fake_services

    monkeypatch.setattr(get_settings(), "usda_api_key", "secret")
    upstream(fake_services)
    young = {"date_of_birth": birthday(15), "guardian_confirmed": True}
    week = str(next_week(make_user()[1]))

    def energies(client):
        plan = client.post("/api/meal-plans", json={"week": week}).json()
        meal = plan["days"][0]["meals"][0]
        paths = (
            "/api/recipes", f"/api/recipes/{meal['recipe']['id']}", "/api/nutrition/foods",
            f"/api/meal-plans/meals/{meal['id']}", "/api/nutrition/usda?q=lentils",
            "/api/nutrition/products?q=spread", f"/api/nutrition/products/{NUTELLA}",
        )  # fmt: skip
        pages = [plan, *(client.get(path).json() for path in paths)]
        pages.append(client.post(f"/api/nutrition/products/{NUTELLA}").json())
        pages.append(client.post("/api/nutrition/usda/172420").json())
        return [list(_energy(page)) for page in pages]

    adult, minor = energies(make_user()[0]), energies(make_user(**young)[0])
    assert all(any(value is not None for value in page) for page in adult)
    assert all(page and all(value is None for value in page) for page in minor)


def _energy(node):
    if isinstance(node, dict):
        for key, value in node.items():
            if key == "energy_kcal":
                yield value
            else:
                yield from _energy(value)
    elif isinstance(node, list):
        for value in node:
            yield from _energy(value)
