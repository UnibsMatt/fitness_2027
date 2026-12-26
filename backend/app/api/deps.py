import hmac
from dataclasses import dataclass
from datetime import date
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.clock import today_in
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import RefreshSession, User, UserProfile
from app.services.safety import SafetyPolicy, policy_for

ACCESS_COOKIE = "fp_access"
REFRESH_COOKIE = "fp_refresh"
CSRF_COOKIE = "fp_csrf"
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

Db = Annotated[Session, Depends(get_db)]


def check_csrf(request: Request) -> None:
    """Double-submit check. Applied to the whole API in main.py."""
    if request.method in SAFE_METHODS:
        return
    cookie = request.cookies.get(CSRF_COOKIE, "")
    header = request.headers.get("x-csrf-token", "")
    if not cookie or not hmac.compare_digest(cookie.encode(), header.encode()):
        raise HTTPException(403, "Your session has expired. Reload the page and try again.")


def current_user(request: Request, db: Db) -> User:
    claims = decode_access_token(request.cookies.get(ACCESS_COOKIE, ""))
    if claims:
        user_id, session_id = claims
        session = db.get(RefreshSession, session_id)
        user = db.get(User, user_id)
        if session and session.revoked_at is None and user and user.is_active:
            return user
    raise HTTPException(401, "Please sign in.")


CurrentUser = Annotated[User, Depends(current_user)]


@dataclass(frozen=True)
class UserContext:
    """The signed-in, onboarded user, plus everything that depends on their local date."""

    user: User
    profile: UserProfile
    policy: SafetyPolicy
    today: date


def user_context(user: CurrentUser) -> UserContext:
    profile = user.profile
    if profile is None:
        raise HTTPException(409, "Finish setting up your profile first.")
    today = today_in(profile.timezone)
    return UserContext(user, profile, policy_for(profile, today), today)


Context = Annotated[UserContext, Depends(user_context)]
