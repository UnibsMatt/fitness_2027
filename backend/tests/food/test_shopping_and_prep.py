from collections import defaultdict
from datetime import date, timedelta

import pytest

from app.services.nutrition import planner, prep, shopping, timing


def shop(client, week):
    return client.get("/api/shopping", params={"week": str(week)}).json()


def prepare(client, week):
    return client.get("/api/meal-plans/prep", params={"week": str(week)}).json()


def test_shopping_adds_up_every_ingredient(db, make_user, next_week):
    client, ctx = make_user(servings=3, pantry=["olive_oil", "salt"])
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    needed = defaultdict(float)
    for item in (i for d in plan.days for m in d.meals for i in m.ingredients):
        needed[item.food.name] += item.grams * 3
    listed = shop(client, plan.week_start)["items"]
    assert {i["name"]: i["grams"] for i in listed} == pytest.approx(needed, abs=0.2)
    assert [i["name"] for i in listed if i["in_pantry"]] == ["Extra virgin olive oil"]
    assert shopping.counts(db, ctx.user.id, plan.week_start) == (len(listed) - 1, 0)


def test_shopping_keeps_ticks_and_extras_when_meals_change(db, make_user, next_week):
    client, ctx = make_user()
    week = next_week(ctx)
    planner.ensure_plan(db, ctx, week)
    first = shop(client, week)
    extra = client.post(f"/api/shopping/{first['id']}/items", json={"name": "Foil"}).json()
    ticked = {i["name"] for i in first["items"]} | {"Foil"}
    for item in [*first["items"], extra]:
        path = f"/api/shopping/items/{item['id']}"
        assert client.patch(path, json={"checked": True}).json()["checked"] is True

    client.post("/api/meal-plans", json={"week": str(week), "regenerate": True})
    second = shop(client, week)
    names = {i["name"] for i in second["items"]}
    assert "Foil" in names and names - ticked and ticked - names  # some stayed, came and went
    for item in second["items"]:
        assert item["checked"] is (item["name"] in ticked), item["name"]

    from_plan = next(i for i in second["items"] if not i["is_manual"])
    assert client.delete(f"/api/shopping/items/{from_plan['id']}").status_code == 400
    assert client.delete(f"/api/shopping/items/{extra['id']}").status_code == 204
    assert "Foil" not in {i["name"] for i in shop(client, week)["items"]}


def test_lists_and_tasks_are_private(db, make_user, next_week):
    owner, ctx = make_user()
    stranger, _ = make_user()
    week = next_week(ctx)
    planner.ensure_plan(db, ctx, week)
    mine, tasks = shop(owner, week), prepare(owner, week)["tasks"]
    item = f"/api/shopping/items/{mine['items'][0]['id']}"
    assert shop(stranger, week) is None and prepare(stranger, week) is None
    assert stranger.post(f"/api/shopping/{mine['id']}/items", json={"name": "x"}).status_code == 404
    assert stranger.patch(item, json={"checked": True}).status_code == 404
    assert stranger.delete(item).status_code == 404
    task = f"/api/meal-plans/prep/tasks/{tasks[0]['id']}"
    assert stranger.patch(task, json={"checked": True}).status_code == 404


def test_prep_keeps_ticks_by_task(db, make_user, next_week):
    client, ctx = make_user()
    week = next_week(ctx)
    plan = planner.ensure_plan(db, ctx, week)
    for task in prepare(client, week)["tasks"]:
        client.patch(f"/api/meal-plans/prep/tasks/{task['id']}", json={"checked": True})
    db.expire_all()
    ticked = {task.key for task in plan.prep_tasks}
    assert all(task.checked for task in plan.prep_tasks)
    # Moving to another recipe for one prepared meal leaves the other tasks ticked.
    cooked = next(key for key in ticked if key.startswith("cook:")).removeprefix("cook:")
    meals = [m for d in plan.days for m in d.meals if m.recipe.key == cooked]
    for meal in meals:
        client.put(f"/api/meal-plans/meals/{meal.id}/recipe", json={"recipe_id": None})
    db.expire_all()
    now = {task.key: task.checked for task in plan.prep_tasks}
    assert f"cook:{cooked}" not in now
    assert "wash" in now and len(now.keys() & ticked) >= 2
    for key, checked in now.items():
        assert checked is (key in ticked), key


@pytest.mark.parametrize(("diet", "minutes"), [("omnivore", 15), ("vegan", 45), ("omnivore", 60)])
def test_prep_is_realistic_and_safe(diet, minutes, db, make_user, next_week):
    client, ctx = make_user(diet=diet, max_prep_minutes=minutes, servings=2)
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    shown = prepare(client, plan.week_start)
    assert date.fromisoformat(shown["prep_day"]) == plan.week_start - timedelta(days=1)
    assert shown["total_minutes"] == max(t["start_minute"] + t["minutes"] for t in shown["tasks"])

    chosen = prep.batches(plan, minutes)
    tasks = prep.schedule(chosen, plan)
    ends = {t.key: t.start_minute + t.minutes for t in tasks}
    stores = [t for t in tasks if t.stage == "store"]
    hands_free = 0
    for batch in chosen:
        end = ends[f"cook:{batch.recipe.key}"]
        for day, _ in batch.fridge:
            assert (day - plan.week_start).days + 1 <= batch.recipe.fridge_days
        assert not batch.freezer or batch.recipe.freezable
        if batch.cold:
            continue
        stored = [t for t in stores if batch.recipe.title in t.title or len(t.title) == 200]
        waits = [t.start_minute - end for t in stored if t.start_minute >= end]
        assert waits and min(waits) <= (45 if batch.has_rice else 75), batch.recipe.title
    active = {f"cook:{b.recipe.key}": b.hands_on for b in chosen}
    for task in tasks:
        assert task.start_minute >= hands_free, f"two jobs at once: {task.title}"
        hands_free = task.start_minute + active.get(task.key, task.minutes)
    if any(not batch.cold for batch in chosen):
        assert shown["total_minutes"] < sum(t.minutes for t in tasks)


def test_daily_checklist_matches_the_plan(db, make_user, next_week):
    client, ctx = make_user()
    plan = planner.ensure_plan(db, ctx, next_week(ctx))
    shown = prepare(client, plan.week_start)
    chosen = {b.recipe.key: b.recipe for b in prep.batches(plan, 45)}
    for day, rows in zip(plan.days, shown["daily"], strict=True):
        for meal, row in zip(day.meals, rows["meals"], strict=True):
            place = timing.storage(meal.recipe, day.day, plan.week_start)
            if meal.recipe.key not in chosen or place is None:
                assert row["status"] == "fresh"
            else:
                assert row["status"] == ("finish" if meal.recipe.fresh_note else "ready")
                assert ("freezer" in row["note"]) is (place == "freezer")
    days = {str(day.day) for day in plan.days}
    assert shown["fresh"] and all(set(entry["days"]) <= days for entry in shown["fresh"])
    assert any("4 °C" in tip for tip in shown["storage_tips"])
