import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.errors import NotFound
from app.models import Notification
from app.schemas.tracking import NotificationOut, NotificationsOut


def notify(
    db: Session, ctx: UserContext, kind: str, key: str, title: str, body: str, link: str
) -> None:
    """Adds a notification once per key, unless the user turned that reminder off."""
    if not ctx.profile.reminders.get(kind, True):
        return
    db.execute(
        insert(Notification)
        .values(
            id=uuid.uuid4(), user_id=ctx.user.id, kind=kind, title=title, body=body, link=link,
            dedupe_key=f"{kind}:{key}",
        )
        .on_conflict_do_nothing()
    )  # fmt: skip


def inbox(db: Session, user_id: uuid.UUID) -> NotificationsOut:
    mine = Notification.user_id == user_id
    items = db.scalars(
        select(Notification).where(mine).order_by(Notification.created_at.desc()).limit(50)
    )
    unread = db.scalar(
        select(func.count()).select_from(Notification).where(mine, Notification.read_at.is_(None))
    )
    return NotificationsOut(
        unread=unread or 0,
        items=[
            NotificationOut(
                id=n.id, kind=n.kind, title=n.title, body=n.body, link=n.link,
                read=n.read_at is not None, created_at=n.created_at,
            )
            for n in items
        ],
    )  # fmt: skip


def mark_read(db: Session, user_id: uuid.UUID, notification_id: uuid.UUID) -> None:
    item = db.get(Notification, notification_id)
    if not item or item.user_id != user_id:
        raise NotFound("Notification not found.")
    item.read_at = item.read_at or datetime.now(UTC)
    db.commit()


def mark_all_read(db: Session, user_id: uuid.UUID) -> None:
    db.execute(
        update(Notification)
        .where(Notification.user_id == user_id, Notification.read_at.is_(None))
        .values(read_at=func.now())
    )
    db.commit()
