import uuid

from fastapi import APIRouter

from app.api.deps import CurrentUser, Db
from app.schemas.tracking import NotificationsOut
from app.services import notifications

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
def inbox(user: CurrentUser, db: Db) -> NotificationsOut:
    return notifications.inbox(db, user.id)


@router.post("/read-all", status_code=204)
def read_all(user: CurrentUser, db: Db) -> None:
    notifications.mark_all_read(db, user.id)


@router.post("/{notification_id}/read", status_code=204)
def read(notification_id: uuid.UUID, user: CurrentUser, db: Db) -> None:
    notifications.mark_read(db, user.id, notification_id)
