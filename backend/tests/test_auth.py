from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select, update

from app.core.rate_limit import reset_rate_limits
from app.models import PasswordResetToken, RefreshSession, User
from app.services import auth
from tests.conftest import PASSWORD, PROFILE, birthday


def email_of(client) -> str:
    return client.get("/api/users/me").json()["email"]


def test_password_is_hashed_and_cookies_are_http_only(make_user, db):
    client, ctx = make_user()
    assert ctx.user.password_hash.startswith("$argon2id$")
    response = client.post(
        "/api/auth/login", json={"email": ctx.user.email.upper(), "password": PASSWORD}
    )
    cookies = response.headers.get_list("set-cookie")
    for name in ("fp_access", "fp_refresh"):
        cookie = next(c for c in cookies if c.startswith(name))
        assert "HttpOnly" in cookie and "SameSite=lax" in cookie
    assert "HttpOnly" not in next(c for c in cookies if c.startswith("fp_csrf"))


def test_login_failures_look_the_same(new_client, make_user):
    client, ctx = make_user()
    wrong = client.post("/api/auth/login", json={"email": ctx.user.email, "password": "x" * 12})
    unknown = client.post("/api/auth/login", json={"email": "no@example.com", "password": "x" * 12})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_duplicate_email_is_rejected(new_client, make_user):
    _, ctx = make_user()
    response = new_client().post(
        "/api/auth/register", json={"email": ctx.user.email.upper(), "password": PASSWORD}
    )
    assert response.status_code == 409


def test_csrf_header_is_required(make_user):
    client, _ = make_user()
    client.event_hooks["request"].clear()
    assert client.post("/api/auth/logout").status_code == 403
    bad = client.post("/api/auth/logout", headers={"X-CSRF-Token": "wrong"})
    assert bad.status_code == 403


def test_logout_revokes_the_access_token_too(make_user):
    client, _ = make_user()
    stolen = client.cookies["fp_access"]
    assert client.post("/api/auth/logout").status_code == 204
    client.cookies.set("fp_access", stolen)
    assert client.get("/api/users/me").status_code == 401


def test_refresh_restores_access_until_it_expires(make_user, db):
    client, ctx = make_user()
    client.cookies.delete("fp_access")
    assert client.get("/api/users/me").status_code == 401
    assert client.post("/api/auth/refresh").status_code == 204
    assert client.get("/api/users/me").status_code == 200
    db.execute(
        update(RefreshSession)
        .where(RefreshSession.user_id == ctx.user.id)
        .values(expires_at=datetime.now(UTC) - timedelta(minutes=1))
    )
    db.commit()
    assert client.post("/api/auth/refresh").status_code == 401


def test_password_reset_works_once_and_signs_out_everywhere(make_user, new_client, db):
    client, ctx = make_user()
    token = auth.create_reset_link(db, ctx.user.email).split("token=")[1]
    assert token not in db.scalars(select(PasswordResetToken.token_hash)).all()
    body = {"token": token, "password": "a brand new password"}
    assert new_client().post("/api/auth/password-reset/confirm", json=body).status_code == 204
    assert new_client().post("/api/auth/password-reset/confirm", json=body).status_code == 400
    assert client.get("/api/users/me").status_code == 401
    login = {"email": ctx.user.email, "password": "a brand new password"}
    assert new_client().post("/api/auth/login", json=login).status_code == 200


def test_reset_request_does_not_reveal_accounts(make_user, new_client):
    _, ctx = make_user()
    answers = [
        new_client().post("/api/auth/password-reset", json={"email": email})
        for email in (ctx.user.email, "nobody@example.com")
    ]
    assert [a.status_code for a in answers] == [202, 202]
    assert answers[0].json() == answers[1].json()


def test_change_password_and_delete_account(make_user, db):
    client, ctx = make_user()
    wrong = {"current_password": "nope", "new_password": "another password"}
    assert client.post("/api/users/me/password", json=wrong).status_code == 400
    assert client.request("DELETE", "/api/users/me", json={"password": "no"}).status_code == 400
    user_id = ctx.user.id
    ok = client.request("DELETE", "/api/users/me", json={"password": PASSWORD})
    assert ok.status_code == 204
    db.expire_all()
    assert db.scalar(select(User).where(User.id == user_id)) is None


def test_login_is_rate_limited(new_client, monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setattr(get_settings(), "rate_limit_enabled", True)
    reset_rate_limits()
    client = new_client()
    body = {"email": "no@example.com", "password": "wrong password"}
    codes = [client.post("/api/auth/login", json=body).status_code for _ in range(11)]
    reset_rate_limits()
    assert codes == [401] * 10 + [429]


PROTECTED = [
    "/users/me", "/profile", "/challenges/current",
    "/training/calendar?start=2027-01-01&end=2027-01-02",
    "/exercises", "/meal-plans?week=2027-01-04", "/recipes", "/nutrition/foods",
    "/shopping?week=2027-01-04", "/progress/dashboard", "/progress/overview", "/reviews",
    "/notifications",
]  # fmt: skip


@pytest.mark.parametrize("path", PROTECTED)
def test_everything_needs_a_login(new_client, path):
    assert new_client().get(f"/api{path}").status_code == 401


def test_profile_rules_by_age(make_user):
    client, _ = make_user(profile=None)
    assert client.get("/api/profile").status_code == 409

    def save(**changes):
        return client.put("/api/profile", json=PROFILE | changes)

    assert save(date_of_birth=birthday(12)).status_code == 400
    assert save(date_of_birth=birthday(15)).status_code == 400
    teen = save(date_of_birth=birthday(15), guardian_confirmed=True, weight_kg=60)
    assert teen.status_code == 200
    assert teen.json()["weight_kg"] is None
    assert teen.json()["policy"]["show_energy"] is False
    assert teen.json()["policy"]["notices"]
    assert client.put("/api/progress/logs/2026-01-05", json={"weight_kg": 60}).status_code == 403
    assert save(training_weekdays=[0, 2]).status_code == 422
