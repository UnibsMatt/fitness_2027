"""One cached HTTP client for every public food source.

Only search words and public ids are ever sent. Nothing about the user leaves the server.
"""

import json
import logging
import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urlsplit

import httpx
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import UpstreamUnavailable
from app.models import ExternalCache

log = logging.getLogger(__name__)
# httpx logs full URLs, and TheMealDB carries its key in the path.
logging.getLogger("httpx").setLevel(logging.WARNING)

TIMEOUT = httpx.Timeout(6, connect=3)
PAUSE_SECONDS = 30
KEEP_DAYS = 90
MAX_BYTES = 3_000_000

transport: httpx.BaseTransport | None = None  # replaced in tests
_paused_until: dict[str, float] = {}


@dataclass(frozen=True)
class Source:
    name: str
    label: str
    base_url: str
    ttl: timedelta
    headers: Mapping[str, str] = field(default_factory=dict, repr=False)


def reset_pauses() -> None:
    _paused_until.clear()


def _cached(db: Session, source: Source, key: str) -> ExternalCache | None:
    return db.scalar(
        select(ExternalCache)
        .where(ExternalCache.provider == source.name, ExternalCache.cache_key == key)
        .execution_options(populate_existing=True)
    )


def _store(db: Session, source: Source, key: str, payload: Any) -> None:
    row = insert(ExternalCache).values(provider=source.name, cache_key=key, payload=payload)
    db.execute(
        row.on_conflict_do_update(
            index_elements=["provider", "cache_key"],
            set_={"payload": row.excluded.payload, "updated_at": func.now()},
        )
    )
    old = datetime.now(UTC) - timedelta(days=KEEP_DAYS)
    db.execute(
        delete(ExternalCache).where(
            ExternalCache.provider == source.name, ExternalCache.updated_at < old
        )
    )
    db.commit()


def _request(source: Source, path: str, params: Mapping[str, str | int]) -> Any:
    headers = {"User-Agent": get_settings().external_user_agent, "Accept": "application/json"}
    with httpx.Client(timeout=TIMEOUT, transport=transport, follow_redirects=False) as client:
        response = client.get(
            source.base_url + path, params=params or None, headers=headers | dict(source.headers)
        )
    if response.status_code == 404:
        return None
    response.raise_for_status()
    if len(response.content) > MAX_BYTES:
        raise ValueError("response too large")
    # PostgreSQL cannot store NUL characters in JSON.
    return json.loads(response.text.replace("\\u0000", ""))


def fetch(
    db: Session,
    source: Source,
    path: str,
    params: Mapping[str, str | int],
    cache_key: str,
    trim: Callable[[Any], Any] = lambda payload: payload,
) -> Any:
    """Fresh cache, then the network once, then stale cache. A failing path rests for 30 seconds.

    `trim` reduces the payload to what we use. A 404 gives None. Commits, so that no database
    connection is held while waiting for someone else's server.
    """
    key = cache_key[:300]
    cached = _cached(db, source, key)
    if cached and cached.updated_at > datetime.now(UTC) - source.ttl:
        return cached.payload
    db.commit()
    pause = f"{source.name}:{path.split('/')[1]}"
    if _paused_until.get(pause, 0) <= time.monotonic():
        try:
            payload = trim(_request(source, path, params))
        except (httpx.HTTPError, ValueError, KeyError, TypeError, AttributeError) as error:
            _paused_until[pause] = time.monotonic() + PAUSE_SECONDS
            status = getattr(getattr(error, "response", None), "status_code", "")
            log.warning("%s failed: %s %s", source.name, type(error).__name__, status)
        else:
            _store(db, source, key, payload)
            return payload
    if cached:
        return cached.payload
    raise UpstreamUnavailable(f"{source.label} isn't answering right now. Try again in a minute.")


def https_image(url: object, hosts: tuple[str, ...]) -> str | None:
    """Only images served over HTTPS by the provider itself."""
    if not isinstance(url, str) or len(url) > 500:
        return None
    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError:
        return None
    if parts.scheme != "https" or parts.username or parts.password or port:
        return None
    return url if parts.hostname in hosts else None


def number(value: object, highest: float) -> float | None:
    """A plausible quantity per 100 g, or None."""
    try:
        result = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    return round(result, 3) if 0 <= result <= highest else None


def words_only(text: str) -> str:
    """Search text as sent and cached: one case, single spaces."""
    return " ".join(text.lower().split())[:60]
