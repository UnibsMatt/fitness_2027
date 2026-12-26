import uuid
from dataclasses import replace
from datetime import timedelta

import pytest

from app.models import RecoveryLog, Workout
from app.schemas.training import ReplaceExerciseInput, ReviewInput, SetInput, WorkoutLogIO
from app.services.challenge import plans, reviews
from app.services.challenge.sync import sync_user
from app.services.progress import dashboard, overview, report
from app.services.training import workouts
from tests.conftest import PROFILE, birthday


def at(ctx, day):
    return replace(ctx, today=day)


def start(client, ctx, db):
    response = client.post("/api/challenges", json={"start": "next_monday"})
    assert response.status_code == 201, response.text
    return plans.active_challenge(db, ctx.user.id)


def train(db, ctx, workout: Workout, *, effort=3, pain=False, weight=20.0):
    day = at(ctx, workout.scheduled_on)
    for item in workout.exercises:
        for number in range(1, item.target_sets + 1):
            data = SetInput(amount=item.target_max, weight_kg=weight)
            workouts.log_set(db, day, workout.id, item.id, number, data)
    log = WorkoutLogIO(duration_minutes=50, effort=effort, energy=4, had_pain=pain)
    workouts.complete(db, day, workout.id, log)
    db.add(RecoveryLog(user_id=ctx.user.id, day=workout.scheduled_on, recovery=4, sleep_hours=8))
    db.commit()


def lifting_sets(workout: Workout) -> int:
    easy = ("mobility", "conditioning")
    return sum(e.target_sets for e in workout.exercises if e.exercise.pattern not in easy)


@pytest.mark.parametrize("days", [3, 4, 5])
@pytest.mark.parametrize("access, minutes", [("home", 30), ("home", 60), ("full_gym", 90)])
def test_calendar_covers_twenty_weeks(make_user, db, days, access, minutes):
    weekdays = [0, 1, 3, 4, 5][:days]
    client, ctx = make_user(
        days_per_week=days, training_weekdays=weekdays, session_minutes=minutes, gym_access=access
    )
    challenge = start(client, ctx, db)
    assert len(challenge.weeks) == 20
    for week in challenge.weeks:
        assert [w.scheduled_on.weekday() for w in week.workouts] == weekdays
        for workout in week.workouts:
            keys = [e.exercise.key for e in workout.exercises]
            assert len(keys) >= 2 and len(keys) == len(set(keys))
            assert minutes <= workouts.summary(workout, ctx.today).estimated_minutes <= minutes + 3
            assert {"abs", "conditioning"} <= {e.exercise.pattern for e in workout.exercises}
    normal, deload = challenge.weeks[2], challenge.weeks[3]
    sets = [sum(map(lifting_sets, week.workouts)) for week in (normal, deload)]
    assert deload.is_deload and sets[1] <= sets[0]
    again = client.post("/api/challenges", json={"start": "this_week"})
    assert again.status_code == 409


def test_good_week_adds_load_and_poor_recovery_eases_off(make_user, db):
    client, ctx = make_user()
    challenge = start(client, ctx, db)
    for workout in challenge.weeks[0].workouts:
        train(db, ctx, workout)
    sunday = at(ctx, challenge.weeks[0].starts_on + timedelta(days=6))
    good = ReviewInput(energy=4, recovery=4, difficulty=3, journal="Felt great")
    result = reviews.submit(db, sunday, 1, good)
    assert result.review.decision == "progress"

    second = challenge.weeks[1].workouts[0]
    out = workouts.detail(db, at(ctx, second.scheduled_on), workouts.find(db, ctx, second.id))
    loaded = [
        e
        for e in out.exercises
        if e.exercise.load_kind in ("machine", "dumbbell") and e.exercise.unit == "reps"
    ]
    assert loaded and all(e.suggested_weight_kg > 20 for e in loaded)

    before = lifting_sets(second)
    tired = reviews.submit(db, sunday, 1, good.model_copy(update={"recovery": 1}))
    assert tired.review.decision == "recover" and tired.next_week.adaptation == "recover"
    db.expire_all()
    assert lifting_sets(second) < before
    # Fewer sets, but still a full session: easy movement fills the time.
    assert workouts.summary(second, ctx.today).estimated_minutes >= 90


def test_missed_weeks_never_make_the_plan_harder(make_user, db):
    client, ctx = make_user(experience="intermediate")
    challenge = start(client, ctx, db)
    first = [lifting_sets(w) for w in challenge.weeks[0].workouts]
    later = at(ctx, challenge.weeks[14].starts_on + timedelta(days=1))
    sync_user(db, later)
    assert all(w.review and not w.review.submitted_by_user for w in challenge.weeks[:14])
    assert {w.review.decision for w in challenge.weeks[:14]} == {"hold"}
    assert challenge.weeks[14].prescription_phase == 1
    assert max(lifting_sets(w) for w in challenge.weeks[14].workouts) <= max(first)


def test_challenge_finishes_with_a_report(make_user, db):
    client, ctx = make_user()
    challenge = start(client, ctx, db)
    for workout in (challenge.weeks[0].workouts[0], challenge.weeks[1].workouts[0]):
        train(db, ctx, workout)
    after = at(ctx, challenge.start_date + timedelta(weeks=20))
    sync_user(db, after)
    result = report.build(db, after)
    assert challenge.status == "completed" and result.is_final and result.weeks_done == 20
    assert result.completed == 2 and result.total_volume_kg > 0 and result.improvements
    assert "report" in [n["kind"] for n in client.get("/api/notifications").json()["items"]]


def test_dashboard_and_overview_reflect_training(make_user, db):
    client, ctx = make_user()
    assert client.get("/api/progress/dashboard").json()["challenge"] is None
    challenge = start(client, ctx, db)
    workout = challenge.weeks[0].workouts[0]
    train(db, ctx, workout)
    day = at(ctx, workout.scheduled_on)
    sync_user(db, day)
    screen = dashboard.build(db, day)
    assert screen.workout.status == "completed" and len(screen.meals) == 5
    assert (screen.week.completed, screen.week.remaining) == (1, 2)
    result = overview.overview(db, day)
    assert result.weeks[0].completed == 1 and result.records and result.streak_weeks == 0
    history = overview.exercise_history(db, day, result.exercises[0].id)
    assert history.sessions[0].week_number == 1


def test_start_this_week_plans_nothing_in_the_past(make_user, db):
    client, ctx = make_user(days_per_week=5, training_weekdays=[0, 1, 2, 3, 4])
    assert client.post("/api/challenges", json={"start": "this_week"}).status_code == 201
    challenge = plans.active_challenge(db, ctx.user.id)
    assert all(w.scheduled_on >= ctx.today for w in challenge.weeks[0].workouts)


def test_changing_training_days_keeps_history(make_user, db):
    from tests.conftest import PROFILE

    client, ctx = make_user()
    challenge = start(client, ctx, db)
    first = challenge.weeks[0].workouts[0]
    train(db, ctx, first)
    changes = {"days_per_week": 4, "training_weekdays": [1, 2, 4, 5]}
    assert client.put("/api/profile", json=PROFILE | changes).status_code == 200
    db.expire_all()
    assert db.get(Workout, first.id).status == "completed"
    assert [w.scheduled_on.weekday() for w in challenge.weeks[5].workouts] == [1, 2, 4, 5]
    assert challenge.plans[-1].version == 2


def test_replace_exercise_and_reschedule(make_user, db):
    client, ctx = make_user()
    challenge = start(client, ctx, db)
    workout = challenge.weeks[0].workouts[0]
    base = f"/api/workouts/{workout.id}"
    item = client.get(base).json()["exercises"][0]
    options = client.get(f"{base}/exercises/{item['id']}/alternatives").json()
    assert options and all(o["pattern"] == item["exercise"]["pattern"] for o in options)
    body = {"exercise_id": options[0]["id"], "apply_to": "remaining"}
    swapped = client.put(f"{base}/exercises/{item['id']}", json=body).json()
    assert swapped["exercises"][0]["exercise"]["id"] == options[0]["id"]
    db.expire_all()
    later = [e.exercise.key for e in challenge.weeks[1].workouts[0].exercises]
    assert options[0]["key"] in later and item["exercise"]["key"] not in later

    taken = challenge.weeks[0].workouts[1].scheduled_on
    free = workout.scheduled_on + timedelta(days=1)
    for day, code in ((taken, 409), (free + timedelta(days=9), 400), (free, 200)):
        response = client.patch(f"{base}/schedule", json={"scheduled_on": str(day)})
        assert response.status_code == code, response.text


def test_sets_are_renumbered_and_bodyweight_ignores_weight(make_user, db):
    client, ctx = make_user(equipment=[], gym_access="home")
    challenge = start(client, ctx, db)
    workout = challenge.weeks[0].workouts[0]
    day = at(ctx, workout.scheduled_on)
    item = workout.exercises[0]
    for number, amount in ((1, 8), (2, 9)):
        workouts.log_set(db, day, workout.id, item.id, number, SetInput(amount=amount, weight_kg=5))
    out = workouts.delete_set(db, day, workout.id, item.id, 1)
    sets = out.exercises[0].sets
    assert [(s.set_number, s.amount, s.weight_kg) for s in sets] == [(1, 9, None)]
    future = client.post(f"/api/workouts/{challenge.weeks[5].workouts[0].id}/start")
    assert future.status_code == 409


def test_users_cannot_reach_each_others_data(make_user, db):
    owner, ctx = make_user()
    challenge = start(owner, ctx, db)
    owner.post("/api/meal-plans", json={"week": str(ctx.today), "regenerate": False})
    plan = owner.get(f"/api/meal-plans?week={ctx.today}").json()
    shopping = owner.get(f"/api/shopping?week={ctx.today}").json()
    note = uuid.UUID(owner.get("/api/notifications").json()["items"][0]["id"])
    workout = challenge.weeks[0].workouts[0]
    item = workout.exercises[0]
    meal = plan["days"][0]["meals"][0]
    part = meal["ingredients"][0]
    stranger, _ = make_user()
    attempts = [
        ("GET", f"/workouts/{workout.id}", None),
        ("POST", f"/workouts/{workout.id}/start", None),
        ("PUT", f"/workouts/{workout.id}/exercises/{item.id}/sets/1", {"amount": 5}),
        ("GET", f"/meal-plans/meals/{meal['id']}", None),
        ("PATCH", f"/meal-plans/meals/{meal['id']}", {"completed": True}),
        ("PUT", f"/meal-plans/meals/{meal['id']}/recipe", {"recipe_id": None}),
        ("PUT", f"/meal-plans/meals/{meal['id']}/ingredients/{part['id']}", {"grams": 5}),
        ("PATCH", f"/shopping/items/{shopping['items'][0]['id']}", {"checked": True}),
        ("POST", f"/shopping/{shopping['id']}/items", {"name": "Bread", "category": "grains"}),
        ("POST", f"/notifications/{note}/read", None),
    ]  # fmt: skip
    for method, path, body in attempts:
        response = stranger.request(method, f"/api{path}", json=body)
        assert response.status_code == 404, (method, path, response.text)


def test_minor_dashboard_hides_energy(make_user, db):
    client, ctx = make_user(date_of_birth=birthday(15), guardian_confirmed=True)
    challenge = start(client, ctx, db)
    day = at(ctx, challenge.start_date)
    sync_user(db, day)
    screen = dashboard.build(db, day)
    assert screen.nutrition.energy_kcal is None
    assert all(m.nutrition.energy_kcal is None for m in screen.meals)
    assert screen.workout.notices


def test_old_plans_are_rebuilt_once_and_history_stays(make_user, db):
    client, ctx = make_user()
    challenge = start(client, ctx, db)
    first, second, third = challenge.weeks[0].workouts
    train(db, ctx, first)
    done = [(e.exercise_id, e.target_sets, e.target_max, len(e.sets)) for e in first.exercises]
    day = at(ctx, second.scheduled_on)
    workouts.start(db, day, second.id)
    moved = third.scheduled_on + timedelta(days=1)
    workouts.reschedule(db, day, third.id, moved)
    # What a plan from before the 90-minute rule looks like.
    challenge.plans[-1].rules_version = 1
    ctx.profile.session_minutes = 45
    db.commit()

    kept = {first.id, second.id}
    sync_user(db, day)
    db.expire_all()
    week = challenge.weeks[0].workouts
    assert kept <= {w.id for w in week} and third.id not in {w.id for w in week}
    assert [
        (e.exercise_id, e.target_sets, e.target_max, len(e.sets)) for e in first.exercises
    ] == done
    assert sorted(w.scheduled_on for w in week)[-1] == moved and len(week) == 3
    assert ctx.profile.session_minutes == 90
    planned = [w for week in challenge.weeks for w in week.workouts if w.status == "planned"]
    assert len(planned) == 58
    assert all(workouts.summary(w, ctx.today).estimated_minutes >= 90 for w in planned)

    versions = len(challenge.plans)
    sync_user(db, day)
    assert len(challenge.plans) == versions


def test_swapping_cardio_keeps_the_session_length(make_user, db):
    client, ctx = make_user()
    workout = start(client, ctx, db).weeks[0].workouts[0]
    cardio = next(e for e in workout.exercises if e.exercise.pattern == "conditioning")
    before = cardio.target_max
    options = client.get(f"/api/workouts/{workout.id}/exercises/{cardio.id}/alternatives").json()
    assert len(options) >= 3 and all(o["pattern"] == "conditioning" for o in options)
    swap = ReplaceExerciseInput(exercise_id=options[0]["id"], apply_to="this")
    workouts.replace_exercise(db, ctx, workout.id, cardio.id, swap)
    assert cardio.target_max == before
    assert workouts.summary(workout, ctx.today).estimated_minutes >= 90


def test_session_length_follows_place_age_and_health(make_user):
    client, ctx = make_user()

    def save(**changes):
        response = client.put("/api/profile", json=PROFILE | changes)
        return response.status_code

    assert save(session_minutes=60) == 400
    assert save(session_minutes=120) == 200
    assert save(session_minutes=60, gym_access="home") == 200
    assert save(session_minutes=60, needs_professional_review=True) == 200
    assert save(session_minutes=60, date_of_birth=birthday(70)) == 200
    assert save(session_minutes=105, date_of_birth=birthday(70)) == 400
    teen = {"date_of_birth": birthday(15), "guardian_confirmed": True}
    assert save(session_minutes=45, **teen) == 200
