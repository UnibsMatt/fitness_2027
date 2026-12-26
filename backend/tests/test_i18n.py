import ast
import itertools
import json
import re
from pathlib import Path

import pytest
from sqlalchemy import select

from app.core import content
from app.core.i18n import tr, tr_sentences, translation, use_locale
from app.models import Exercise, Food, Notification, Recipe, User
from app.seed.loader import parse_exercises, parse_foods
from app.services import auth
from app.services.challenge.phases import PHASES
from app.services.safety import policy_for
from app.services.training.splits import SPLITS

APP = Path(__file__).parents[1] / "app"
IT = {"Accept-Language": "it-IT,it;q=0.9,en;q=0.8"}


def italian(text: str, **kwargs) -> str:
    with use_locale("it"):
        return tr(text, **kwargs)


def test_tr_leaves_english_and_unknown_text_alone():
    assert tr("Please sign in.") == "Please sign in."
    assert italian("Please sign in.") == "Accedi per continuare."
    assert italian("Something a user wrote.") == "Something a user wrote."
    assert italian("") == ""


@pytest.mark.parametrize(
    ("english", "expected"),
    [
        ("You slept 5.5 hours a night on average.", "Hai dormito in media 5,5 ore a notte."),
        ("You lifted 12,345 kg in total.", "Hai sollevato in totale 12.345 kg."),
        (
            "Seven days of meals from 04 January.",
            "Pasti per sette giorni, a partire da: 4 gennaio.",
        ),
        (
            "Log upper body and core, or leave it. Rest counts too.",
            "Registra l'allenamento «parte superiore e core» oppure lascia stare. "
            "Anche il riposo conta.",
        ),
        ("About 3 slices", "Circa 3 fette"),
        ("About 1 medium potato", "Circa 1 patata media"),
        ("About 2 medium tomatoes", "Circa 2 pomodori medi"),
        ("About 1 tbsp", "Circa 1 cucchiaio"),
        ("About 4 tbsp", "Circa 4 cucchiai"),
        ("About 2 cans (240 g drained)", "Circa 2 lattine (240 g sgocciolati)"),
        ("Contains milk (intolerance): Parmesan", "Contiene latte (intolleranza): Parmesan"),
        ("You exclude fish", "Hai escluso: fish"),
        ("Check the label for gluten, milk", "Controlla in etichetta: glutine, latte"),
        ("Mon, Sun", "lun, dom"),
    ],
)
def test_templates_keep_and_localise_their_values(english, expected):
    assert italian(english) == expected


def test_names_and_stored_compositions():
    names = {"Tuna in water, drained": "Tonno al naturale", "Rice": "Riso", "Bake": "Cuoci"}
    detail = (
        "Bake: 2 portions for Mon, Tue. Full amounts: Tuna in water, drained 1.2 kg, Rice 80 g."
    )
    assert italian(detail, names=names) == (
        "Cuoci: 2 porzioni per lun, mar. Quantità totali: Tonno al naturale 1,2 kg, Riso 80 g."
    )
    with use_locale("it"):
        storage = tr_sentences(
            "Shallow boxes, lids ajar until cool, then into a fridge at 4 °C or below. "
            "Freeze the later portions of: Bake. Rice first: chill it within 1 hour of cooking.",
            names=names,
        )
    assert "Congela le porzioni per dopo di: Cuoci. Prima il riso" in storage


def test_errors_follow_accept_language(new_client):
    client = new_client()
    assert client.get("/api/users/me").json() == {"detail": "Please sign in."}
    assert client.get("/api/users/me", headers=IT).json() == {"detail": "Accedi per continuare."}
    assert client.get("/api/nowhere", headers=IT).json() == {"detail": "Non trovato"}
    wrong = {"email": "nobody@example.com", "password": "not the password"}
    response = client.post("/api/auth/login", json=wrong, headers=IT)
    assert response.json() == {"detail": "Email o password non corretta."}


def test_validation_errors_are_translated_in_the_same_shape(new_client, make_user):
    client = new_client()
    body = {"email": "nope", "password": "short"}
    english = client.post("/api/auth/register", json=body).json()["detail"]
    detail = client.post("/api/auth/register", json=body, headers=IT).json()["detail"]
    assert [e["loc"] for e in detail] == [e["loc"] for e in english]
    assert [e["msg"] for e in detail] == [
        "L'indirizzo email non è valido",
        "Inserisci almeno 10 caratteri",
    ]
    assert english[1]["msg"] == "String should have at least 10 characters"

    client, _ = make_user()
    profile = client.get("/api/profile").json()
    fields = {k: v for k, v in profile.items() if k not in ("age", "reminders", "policy")}
    response = client.put("/api/profile", json=fields | {"training_weekdays": [1]}, headers=IT)
    assert response.json()["detail"][0]["msg"] == (
        "Value error, Scegli esattamente 3 giorni di allenamento"
    )


def test_stored_notification_is_shown_in_italian(make_user, db):
    client, ctx = make_user()
    db.add(
        Notification(
            user_id=ctx.user.id, kind="workout", title="Today's workout is ready",
            body="Full body and core", link="/training", dedupe_key="test",
        )
    )  # fmt: skip
    db.commit()
    [item] = client.get("/api/notifications", headers=IT).json()["items"]
    assert (item["title"], item["body"]) == ("L'allenamento di oggi è pronto", "Total body e core")
    [item] = client.get("/api/notifications").json()["items"]
    assert (item["title"], item["body"]) == ("Today's workout is ready", "Full body and core")


def test_a_week_in_italian_is_stored_in_english(make_user, db):
    client, ctx = make_user(allergies=[{"allergen": "milk"}], session_minutes=90)
    started = client.post("/api/challenges", json={"start": "next_monday"}, headers=IT).json()
    assert started["phases"][0]["name"] == "Fondamenta"
    assert started["split_name"] == "Parte superiore, inferiore e total body"

    week = started["start_date"]
    plan = client.post("/api/meal-plans", json={"week": week}, headers=IT)
    assert plan.status_code == 201, plan.text
    assert any("Leggi sempre l'etichetta" in note for note in plan.json()["notes"])

    prep = client.get(f"/api/meal-plans/prep?week={week}", headers=IT).json()
    english = client.get(f"/api/meal-plans/prep?week={week}").json()
    for ours, theirs in zip(prep["tasks"], english["tasks"], strict=True):
        for name in ("title", "detail", "storage"):
            text = ours[name]
            assert not re.search(r"Full amounts|portions? for|Fridge|Freezer|Keep |chill", text)
            assert theirs[name] != text or not theirs[name] or name == "title"

    items = client.get(f"/api/shopping?week={week}", headers=IT).json()["items"]
    for item in items:
        assert not re.search(r"About|Check the label|weight|Juice|Plus:", item["note"]), item

    calendar = client.get(f"/api/training/calendar?start={week}&end={week}", headers=IT).json()
    assert calendar[0]["title"] == "Parte superiore e core"

    db.expire_all()
    assert db.scalar(select(Food).where(Food.key == "rice")).name == "Carnaroli-style rice"
    titles = [t["title"] for t in client.get(f"/api/meal-plans/prep?week={week}").json()["tasks"]]
    assert titles == [t["title"] for t in english["tasks"]]


def test_exercises_and_foods_are_named_and_searched_in_italian(make_user, db, monkeypatch):
    italian_content = {"it_exercises.json": {"leg_press": {"name": "Pressa per le gambe"}}}
    monkeypatch.setattr(content, "_catalogue", lambda name: italian_content.get(name, {}))
    client, _ = make_user()
    [found] = client.get("/api/exercises?q=pressa per", headers=IT).json()
    assert found["name"] == "Pressa per le gambe"
    assert "quadricipiti" in found["muscles"]
    assert found["description"] == db.scalar(
        select(Exercise.description).where(Exercise.key == "leg_press")
    )  # no Italian yet, so English
    [found] = client.get("/api/exercises?q=pressa per").json()
    assert found["name"] == "Leg press"

    foods = client.get("/api/nutrition/foods?q=riso", headers=IT).json()
    assert foods and all("iso" in food["name"].lower() for food in foods)
    recipes = client.get("/api/recipes", headers=IT).json()
    assert [r["title"] for r in recipes] == sorted((r["title"] for r in recipes), key=str.casefold)
    stored = set(db.scalars(select(Recipe.title_it)))
    assert {r["title"] for r in recipes} <= stored


def test_reset_email_uses_the_saved_language(make_user, db, monkeypatch):
    sent = []
    monkeypatch.setattr("app.api.auth.send_email", lambda *message: sent.append(message))
    client, ctx = make_user()
    client.put("/api/users/me/locale", json={"locale": "it"})
    reply = client.post("/api/auth/password-reset", json={"email": ctx.user.email})
    assert reply.json()["detail"].startswith("If that address")
    [(_, subject, body)] = sent
    assert subject == "Reimposta la tua password di Fiveplate"
    assert f"entro {auth.RESET_MINUTES} minuti" in body and "/reset-password?token=" in body
    db.expire_all()
    assert db.get(User, ctx.user.id).locale == "it"


# Completeness: every English sentence in the code needs an Italian one.

# Text that never reaches a user.
INTERNAL = {
    "Background sync failed", "Sync failed for one user", "Catalogue ready",
    "Email not sent: SMTP is not configured", "Email could not be sent",
    "Open Food Facts", "USDA FoodData Central", "JWT_SECRET still has its placeholder value",
    "Email to %s\n%s\n%s", "%(asctime)s %(levelname)s %(name)s %(message)s",
    "%s failed: %s %s", "SELECT 1", "response too large", "Value error, ",
    # Pieces of longer messages, covered by the whole-message keys.
    " Keep back what you add later. 1.", " Freeze the later portions of: 1.",
    " Rice first: chill it within 1 hour of cooking.", "1. Check the label for 1",
    "1: 1 portion", "1: 1 portions", "Full amounts: 1.", "Recipe says",
    "Foundation,SR Legacy",  # USDA data types
}  # fmt: skip
SKIPPED_FILES = {"vocabulary.py", "it.py", "config.py"}


def _variants(node: ast.expr) -> list[str]:
    """The texts a literal or f-string can produce, with 1 for each unknown value."""
    if isinstance(node, ast.Constant):
        return [node.value] if isinstance(node.value, str) else []
    if not isinstance(node, ast.JoinedStr):
        return []
    parts = []
    for value in node.values:
        if isinstance(value, ast.Constant):
            parts.append([value.value])
            continue
        inner = value.value
        if isinstance(inner, ast.IfExp):
            choices = [*_variants(inner.body), *_variants(inner.orelse)]
            parts.append(choices or ["1"])
        else:
            parts.append(["1"])
    return ["".join(chosen) for chosen in itertools.product(*parts)]


def _sentences() -> dict[str, str]:
    found = {}
    for path in APP.rglob("*.py"):
        if path.name in SKIPPED_FILES or {"seed", "models"} & set(path.parts):
            continue
        tree = ast.parse(path.read_text(encoding="utf-8"))
        docstrings = {
            id(n.value) for n in ast.walk(tree)
            if isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant)
        }  # fmt: skip
        inside = {
            id(part) for n in ast.walk(tree) if isinstance(n, ast.JoinedStr) for part in n.values
        }
        for node in ast.walk(tree):
            if not isinstance(node, ast.Constant | ast.JoinedStr):
                continue
            if id(node) in docstrings or id(node) in inside:
                continue
            for text in _variants(node):
                # A sentence: starts like one and has a space.
                if re.match(r"\s*[A-Z1%][^\n]*[ \n]", text) and re.search("[a-z]{3}", text):
                    found[text] = path.name
    return found


def test_every_sentence_in_the_code_has_italian():
    sentences = _sentences()
    assert len(sentences) > 150
    missing = {
        text: where for text, where in sentences.items()
        if text not in INTERNAL and translation(text) is None and translation(text.strip()) is None
    }  # fmt: skip
    assert not missing, missing


def test_every_listed_value_has_italian():
    values = [name for name, _ in SPLITS.values()]
    values += [template.title for _, templates in SPLITS.values() for template in templates]
    for phase in PHASES:
        values += [phase.name, phase.summary, *phase.goals]
    values += [muscle for exercise in parse_exercises() for muscle in exercise["muscles"]]
    values += [f"About 2 {food['unit_name']}" for food in parse_foods() if food["unit_name"]]
    assert not [v for v in values if translation(v) is None]


def test_every_safety_notice_has_italian(make_user):
    _, ctx = make_user()
    notices = set()
    for born, review in itertools.product((2012, 1990, 1950), (True, False)):
        ctx.profile.date_of_birth = ctx.today.replace(year=born, day=1)
        ctx.profile.needs_professional_review = review
        notices |= set(policy_for(ctx.profile, ctx.today).notices)
    assert len(notices) == 4
    assert not [n for n in notices if translation(n) is None]


def test_translated_content_matches_the_catalogue():
    keys = {e["key"] for e in parse_exercises()}
    path = APP / "locales" / "it_exercises.json"
    if path.exists():
        assert set(json.loads(path.read_text(encoding="utf-8"))) <= keys
