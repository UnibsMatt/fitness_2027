"""In-process sliding-window limiter. The API runs one worker; nginx adds a second limit."""

import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from app.core.config import get_settings

_hits: dict[str, deque[float]] = defaultdict(deque)
_lock = threading.Lock()


def client_ip(request: Request) -> str:
    # nginx overwrites X-Real-IP, so a client cannot choose its own value.
    return request.headers.get("x-real-ip") or (request.client.host if request.client else "?")


def rate_limit(name: str, limit: int, window_seconds: int):
    def dependency(request: Request) -> None:
        if not get_settings().rate_limit_enabled:
            return
        now = time.monotonic()
        key = f"{name}:{client_ip(request)}"
        with _lock:
            if len(_hits) > 10_000:
                for stale in [k for k, v in _hits.items() if not v or v[-1] < now - 3600]:
                    del _hits[stale]
            hits = _hits[key]
            while hits and hits[0] <= now - window_seconds:
                hits.popleft()
            if len(hits) >= limit:
                retry = int(hits[0] + window_seconds - now) + 1
                raise HTTPException(
                    429, "Too many attempts. Wait a moment.", headers={"Retry-After": str(retry)}
                )
            hits.append(now)

    return dependency


def reset_rate_limits() -> None:
    with _lock:
        _hits.clear()
