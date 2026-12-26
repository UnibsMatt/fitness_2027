from datetime import timedelta

import httpx
import pytest
from sqlalchemy import delete

from app.core.clock import monday_of
from app.integrations import client as http
from app.models import ExternalCache


@pytest.fixture(autouse=True)
def upstream(monkeypatch):
    """No test reaches the internet. `upstream(handler)` installs fake services."""
    calls: list[httpx.Request] = []

    def install(handler):
        def record(request: httpx.Request) -> httpx.Response:
            calls.append(request)
            return handler(request)

        monkeypatch.setattr(http, "transport", httpx.MockTransport(record))
        http.reset_pauses()
        return calls

    def offline(request):
        raise httpx.ConnectError("offline", request=request)

    install(offline)
    return install


@pytest.fixture
def clean_cache(db):
    db.execute(delete(ExternalCache))
    db.commit()


@pytest.fixture
def next_week():
    """A week in which every meal can still change."""

    def of(ctx):
        return monday_of(ctx.today) + timedelta(days=7)

    return of
