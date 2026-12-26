import uuid

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import Food


def shared(db: Session) -> list[Food]:
    return list(db.scalars(select(Food).where(Food.owner_id.is_(None)).order_by(Food.name)))


def visible(db: Session, user_id: uuid.UUID) -> list[Food]:
    """The shared catalogue plus the foods this user imported."""
    mine = or_(Food.owner_id.is_(None), Food.owner_id == user_id)
    return list(db.scalars(select(Food).where(mine).order_by(Food.name)))


def by_key(db: Session, key: str) -> Food | None:
    return db.scalar(select(Food).where(Food.key == key))
