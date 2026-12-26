import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import ARRAY, CheckConstraint, ForeignKey, SmallInteger, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, IdMixin, TimestampMixin


def user_fk(**kwargs: Any) -> Mapped[uuid.UUID]:
    return mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, **kwargs)


class User(IdMixin, TimestampMixin, Base):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    is_active: Mapped[bool] = mapped_column(default=True)
    locale: Mapped[str | None] = mapped_column(String(5))

    profile: Mapped["UserProfile | None"] = relationship(back_populates="user")


class RefreshSession(IdMixin, TimestampMixin, Base):
    __tablename__ = "refresh_sessions"

    user_id: Mapped[uuid.UUID] = user_fk()
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class PasswordResetToken(IdMixin, TimestampMixin, Base):
    __tablename__ = "password_reset_tokens"

    user_id: Mapped[uuid.UUID] = user_fk()
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


class UserProfile(IdMixin, TimestampMixin, Base):
    __tablename__ = "user_profiles"
    __table_args__ = (
        CheckConstraint("days_per_week BETWEEN 3 AND 5", name="days_per_week"),
        CheckConstraint("cardinality(training_weekdays) = days_per_week", name="weekday_count"),
        CheckConstraint("servings BETWEEN 1 AND 8", name="servings"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    first_name: Mapped[str] = mapped_column(String(80))
    date_of_birth: Mapped[date]
    sex: Mapped[str | None] = mapped_column(String(20))
    height_cm: Mapped[float]
    weight_kg: Mapped[float | None]
    experience: Mapped[str] = mapped_column(String(20))
    days_per_week: Mapped[int] = mapped_column(SmallInteger)
    training_weekdays: Mapped[list[int]] = mapped_column(ARRAY(SmallInteger))
    session_minutes: Mapped[int] = mapped_column(SmallInteger)
    gym_access: Mapped[str] = mapped_column(String(20))
    equipment: Mapped[list[str]] = mapped_column(ARRAY(String(30)))
    needs_professional_review: Mapped[bool] = mapped_column(default=False)
    guardian_confirmed: Mapped[bool] = mapped_column(default=False)
    diet: Mapped[str] = mapped_column(String(20), default="omnivore")
    budget: Mapped[str] = mapped_column(String(10), default="medium")
    max_prep_minutes: Mapped[int] = mapped_column(SmallInteger, default=45)
    servings: Mapped[int] = mapped_column(SmallInteger, default=1)
    portion_scale: Mapped[float] = mapped_column(default=1.0)
    pantry: Mapped[list[str]] = mapped_column(ARRAY(String(60)), default=list)
    timezone: Mapped[str] = mapped_column(String(60), default="Europe/Rome")
    reminders: Mapped[dict[str, bool]] = mapped_column(JSONB, default=dict)

    user: Mapped[User] = relationship(back_populates="profile")


class FitnessGoal(IdMixin, TimestampMixin, Base):
    __tablename__ = "fitness_goals"
    __table_args__ = (UniqueConstraint("user_id", "kind"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    kind: Mapped[str] = mapped_column(String(30))


class FoodExclusion(IdMixin, TimestampMixin, Base):
    """A food the user does not want. `term` is matched against names, groups and components."""

    __tablename__ = "food_exclusions"
    __table_args__ = (UniqueConstraint("user_id", "term"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    term: Mapped[str] = mapped_column(String(60))


class FoodAllergy(IdMixin, TimestampMixin, Base):
    """One of the 14 EU-regulated allergens. Intolerances are excluded just as strictly."""

    __tablename__ = "food_allergies"
    __table_args__ = (UniqueConstraint("user_id", "allergen"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    allergen: Mapped[str] = mapped_column(String(30))
    kind: Mapped[str] = mapped_column(String(20), default="allergy")
