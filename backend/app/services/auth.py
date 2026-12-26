import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import Conflict, DomainError, Unauthorized
from app.core.security import (
    create_access_token,
    hash_password,
    hash_token,
    new_opaque_token,
    verify_password,
)
from app.models import PasswordResetToken, RefreshSession, User

RESET_MINUTES = 30


@dataclass(frozen=True)
class IssuedTokens:
    access: str
    refresh: str


def _now() -> datetime:
    return datetime.now(UTC)


def find_user(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower()))


def register(db: Session, email: str, password: str) -> User:
    user = User(email=email.lower(), password_hash=hash_password(password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise Conflict("An account with this email already exists.") from error
    return user


def authenticate(db: Session, email: str, password: str) -> User:
    user = find_user(db, email)
    valid = verify_password(password, user.password_hash if user else None)
    if not user or not valid or not user.is_active:
        raise Unauthorized("Email or password is incorrect.")
    return user


def open_session(db: Session, user_id: uuid.UUID) -> IssuedTokens:
    refresh = new_opaque_token()
    session = RefreshSession(
        id=uuid.uuid4(),
        user_id=user_id,
        token_hash=hash_token(refresh),
        expires_at=_now() + timedelta(days=get_settings().refresh_token_days),
    )
    db.add(session)
    db.commit()
    return IssuedTokens(create_access_token(user_id, session.id), refresh)


def renew_session(db: Session, refresh: str) -> IssuedTokens:
    """Keeps the refresh token for the life of the session, so parallel tabs can't log each other out."""
    session = db.scalar(
        select(RefreshSession).where(RefreshSession.token_hash == hash_token(refresh))
    )
    if not session or session.revoked_at or session.expires_at <= _now():
        raise Unauthorized("Please sign in.")
    return IssuedTokens(create_access_token(session.user_id, session.id), refresh)


def close_session(db: Session, refresh: str) -> None:
    db.execute(
        update(RefreshSession)
        .where(RefreshSession.token_hash == hash_token(refresh))
        .values(revoked_at=func.now())
    )
    db.commit()


def _set_password(db: Session, user: User, password: str) -> None:
    """Changes the password and signs out every device."""
    user.password_hash = hash_password(password)
    db.execute(
        update(RefreshSession)
        .where(RefreshSession.user_id == user.id, RefreshSession.revoked_at.is_(None))
        .values(revoked_at=func.now())
    )


def change_password(db: Session, user: User, current: str, new: str) -> None:
    if not verify_password(current, user.password_hash):
        raise DomainError("Your current password is incorrect.")
    _set_password(db, user, new)
    db.commit()


def delete_account(db: Session, user: User, password: str) -> None:
    if not verify_password(password, user.password_hash):
        raise DomainError("Your password is incorrect.")
    db.execute(User.__table__.delete().where(User.id == user.id))
    db.commit()


def create_reset_link(db: Session, email: str) -> str | None:
    user = find_user(db, email)
    if not user or not user.is_active:
        return None
    token = new_opaque_token()
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(token),
            expires_at=_now() + timedelta(minutes=RESET_MINUTES),
        )
    )
    db.commit()
    return f"{get_settings().app_url.rstrip('/')}/reset-password?token={token}"


def reset_password(db: Session, token: str, password: str) -> None:
    reset = db.scalar(
        select(PasswordResetToken)
        .where(PasswordResetToken.token_hash == hash_token(token))
        .with_for_update()
    )
    if not reset or reset.used_at or reset.expires_at <= _now():
        raise DomainError("This link has expired or was already used. Ask for a new one.")
    user = db.get(User, reset.user_id)
    _set_password(db, user, password)
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=func.now())
    )
    db.commit()
