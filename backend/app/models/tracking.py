import uuid
from datetime import date, datetime

from sqlalchemy import CheckConstraint, SmallInteger, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdMixin, TimestampMixin
from app.models.user import user_fk


class ProgressLog(IdMixin, TimestampMixin, Base):
    __tablename__ = "progress_logs"
    __table_args__ = (
        UniqueConstraint("user_id", "day"),
        CheckConstraint("water_ml BETWEEN 0 AND 10000", name="water"),
    )

    user_id: Mapped[uuid.UUID] = user_fk()
    day: Mapped[date]
    water_ml: Mapped[int] = mapped_column(default=0)
    notes: Mapped[str] = mapped_column(Text, default="")
    # Optional, and only accepted from adults.
    weight_kg: Mapped[float | None]
    waist_cm: Mapped[float | None]


class RecoveryLog(IdMixin, TimestampMixin, Base):
    __tablename__ = "recovery_logs"
    __table_args__ = (UniqueConstraint("user_id", "day"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    day: Mapped[date]
    sleep_hours: Mapped[float | None]
    energy: Mapped[int | None] = mapped_column(SmallInteger)
    recovery: Mapped[int | None] = mapped_column(SmallInteger)
    soreness: Mapped[int | None] = mapped_column(SmallInteger)


class Notification(IdMixin, TimestampMixin, Base):
    __tablename__ = "notifications"
    __table_args__ = (UniqueConstraint("user_id", "dedupe_key"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    kind: Mapped[str] = mapped_column(String(30))
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text, default="")
    link: Mapped[str] = mapped_column(String(200), default="/")
    dedupe_key: Mapped[str] = mapped_column(String(80))
    read_at: Mapped[datetime | None]
