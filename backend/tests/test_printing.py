from datetime import timedelta

from app.core.clock import monday_of


def test_training_weeks_come_with_everything_a_page_needs(make_user):
    client, _ = make_user()
    assert client.get("/api/training/print").status_code == 404
    client.post("/api/challenges", json={"start": "next_monday"})
    weeks = client.get("/api/training/print", params={"first": 19, "weeks": 4}).json()
    assert [w["week"]["number"] for w in weeks] == [19, 20]
    for week in weeks:
        assert len(week["workouts"]) == 3
        assert all(e["exercise"]["technique"] for w in week["workouts"] for e in w["exercises"])
    everything = client.get("/api/training/print", params={"weeks": 20}).json()
    assert sum(len(w["workouts"]) for w in everything) == 60
    other, _ = make_user()
    assert other.get("/api/training/print").status_code == 404


def test_recipe_weeks_are_planned_when_missing(make_user):
    client, ctx = make_user(allergies=[{"allergen": "fish", "kind": "allergy"}])
    monday = monday_of(ctx.today)
    body = {"week": str(ctx.today), "weeks": 4}
    response = client.post("/api/meal-plans/print", json=body)
    assert response.status_code == 200, response.text
    weeks = response.json()
    starts = [str(monday + timedelta(weeks=n)) for n in range(4)]
    assert [w["plan"]["week_start"] for w in weeks] == starts
    for week in weeks:
        meals = [m for day in week["plan"]["days"] for m in day["meals"] if m["recipe"]]
        assert {m["recipe"]["id"] for m in meals} == {r["id"] for r in week["recipes"]}
        assert not [i for m in meals for i in m["ingredients"] if "fish" in i["allergens"]]
        assert all(r["steps"] and not r["blocked_by"] for r in week["recipes"])
    # Printing again changes nothing.
    again = client.post("/api/meal-plans/print", json=body).json()
    assert [w["plan"] for w in again] == [w["plan"] for w in weeks]
    past = {"week": str(monday - timedelta(days=1)), "weeks": 1}
    assert client.post("/api/meal-plans/print", json=past).status_code == 400


def test_finished_meals_that_break_new_rules_are_not_printed(make_user):
    client, ctx = make_user()
    body = {"week": str(ctx.today)}
    days = client.post("/api/meal-plans/print", json=body).json()[0]["plan"]["days"]
    today = next(d for d in days if d["date"] == str(ctx.today))
    meal = next(m for m in today["meals"] if any(i["allergens"] for i in m["ingredients"]))
    allergen = next(a for i in meal["ingredients"] for a in i["allergens"])
    client.patch(f"/api/meal-plans/meals/{meal['id']}", json={"completed": True})
    rules = {"exclusions": [], "allergies": [{"allergen": allergen, "kind": "allergy"}]}
    assert client.put("/api/profile/exclusions", json=rules).status_code == 200
    week = client.post("/api/meal-plans/print", json=body).json()[0]
    meals = [m for d in week["plan"]["days"] for m in d["meals"]]
    assert next(m for m in meals if m["id"] == meal["id"])["recipe"] is None
    assert not [i for m in meals for i in m["ingredients"] if allergen in i["allergens"]]
    assert not [i for r in week["recipes"] for i in r["ingredients"] if allergen in i["allergens"]]
