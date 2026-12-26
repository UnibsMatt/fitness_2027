import os
import uuid
from datetime import date

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

ADMIN_URL = make_url(
    os.environ.get(
        "TEST_DATABASE_URL", "postgresql+psycopg://postgres:test@127.0.0.1:55432/postgres"
    )
).update_query_dict({"connect_timeout": "3"})
# One database per process, so parallel workers and parallel runs never share one.
TEST_DB = f"fiveplate_test_{os.environ.get('PYTEST_XDIST_WORKER', 'main')}_{os.getpid()}"
os.environ |= {
    "DATABASE_URL": ADMIN_URL.set(database=TEST_DB).render_as_string(hide_password=False),
    "JWT_SECRET": "test-secret-test-secret-test-secret-00",
    "ENVIRONMENT": "test",
    "COOKIE_SECURE": "false",
    "RATE_LIMIT_ENABLED": "false",
    "BACKGROUND_SYNC": "false",
}

PROFILE = {
    "first_name": "Giulia",
    "date_of_birth": "1994-05-12",
    "sex": "female",
    "height_cm": 168,
    "weight_kg": None,
    "experience": "beginner",
    "goals": ["build_strength"],
    "gym_access": "full_gym",
    "equipment": ["dumbbells", "barbell", "rack", "bench", "machines", "cables", "bands"],
    "days_per_week": 3,
    "training_weekdays": [0, 2, 4],
    "session_minutes": 60,
    "needs_professional_review": False,
    "guardian_confirmed": False,
    "diet": "omnivore",
    "allergies": [],
    "exclusions": [],
    "budget": "medium",
    "max_prep_minutes": 45,
    "servings": 1,
    "portion_scale": 1,
    "pantry": [],
    "timezone": "Europe/Rome",
}
PASSWORD = "correct horse battery"


@pytest.fixture(scope="session", autouse=True)
def database():
    from alembic import command
    from alembic.config import Config

    from app.db.session import get_engine, session_factory
    from app.seed.loader import seed_catalogue

    admin = create_engine(ADMIN_URL, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{TEST_DB}" WITH (FORCE)'))
        connection.execute(text(f'CREATE DATABASE "{TEST_DB}"'))
    command.upgrade(Config("alembic.ini"), "head")
    with session_factory()() as session:
        seed_catalogue(session)
    yield
    get_engine().dispose()
    with admin.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{TEST_DB}" WITH (FORCE)'))
    admin.dispose()


@pytest.fixture
def db():
    from app.db.session import session_factory

    with session_factory()() as session:
        yield session


@pytest.fixture
def new_client():
    """Returns signed-out clients that send the CSRF header like the frontend does."""
    from fastapi.testclient import TestClient

    from app.main import app

    def add_csrf(request):
        for part in request.headers.get("cookie", "").split("; "):
            if part.startswith("fp_csrf="):
                request.headers["X-CSRF-Token"] = part.removeprefix("fp_csrf=")

    def create() -> TestClient:
        client = TestClient(app)
        client.event_hooks["request"].append(add_csrf)
        assert client.get("/api/auth/csrf").status_code == 204
        return client

    return create


@pytest.fixture
def make_user(db, new_client):
    """make_user(**profile_overrides) -> (signed-in client, UserContext). profile=None skips it."""
    from app.api.deps import UserContext, user_context
    from app.models import User

    def create(profile: dict | None = PROFILE, **overrides) -> tuple[object, UserContext | None]:
        client = new_client()
        email = f"{uuid.uuid4().hex}@example.com"
        response = client.post("/api/auth/register", json={"email": email, "password": PASSWORD})
        assert response.status_code == 201, response.text
        if profile is None:
            return client, None
        response = client.put("/api/profile", json=profile | overrides)
        assert response.status_code == 200, response.text
        return client, user_context(
            db.get(User, uuid.UUID(client.get("/api/users/me").json()["id"]))
        )

    return create


def birthday(age: int) -> str:
    today = date.today()
    return date(today.year - age, 1, 1).isoformat()
