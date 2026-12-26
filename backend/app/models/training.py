import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    ARRAY,
    CheckConstraint,
    ForeignKey,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, IdMixin, TimestampMixin
from app.models.user import user_fk


class Challenge(IdMixin, TimestampMixin, Base):
    __tablename__ = "challenges"
    __table_args__ = (CheckConstraint("EXTRACT(ISODOW FROM start_date) = 1", name="monday"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    start_date: Mapped[date]
    status: Mapped[str] = mapped_column(String(20), default="active")  # active, completed, stopped

    weeks: Mapped[list["ChallengeWeek"]] = relationship(
        back_populates="challenge", order_by="ChallengeWeek.number", cascade="all, delete-orphan"
    )
    plans: Mapped[list["TrainingPlan"]] = relationship(
        back_populates="challenge", order_by="TrainingPlan.version", cascade="all, delete-orphan"
    )


class ChallengeWeek(IdMixin, TimestampMixin, Base):
    __tablename__ = "challenge_weeks"
    __table_args__ = (
        UniqueConstraint("challenge_id", "number"),
        CheckConstraint("number BETWEEN 1 AND 20", name="number"),
    )

    challenge_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("challenges.id", ondelete="CASCADE"), index=True
    )
    number: Mapped[int] = mapped_column(SmallInteger)
    phase: Mapped[int] = mapped_column(SmallInteger)
    # The phase whose sets and reps are used. Stays behind `phase` until recovery allows more.
    prescription_phase: Mapped[int] = mapped_column(SmallInteger)
    starts_on: Mapped[date]
    is_deload: Mapped[bool] = mapped_column(default=False)
    # Set by the previous week's review.
    adaptation: Mapped[str | None] = mapped_column(String(20))
    adaptation_reasons: Mapped[list[str]] = mapped_column(JSONB, default=list)

    challenge: Mapped[Challenge] = relationship(back_populates="weeks")
    workouts: Mapped[list["Workout"]] = relationship(
        back_populates="week", order_by="Workout.scheduled_on", cascade="all, delete-orphan"
    )
    review: Mapped["WeeklyReview | None"] = relationship(back_populates="week")


class TrainingPlan(IdMixin, TimestampMixin, Base):
    """The weekly split. Changing training days mid-challenge adds a new version."""

    __tablename__ = "training_plans"
    __table_args__ = (UniqueConstraint("challenge_id", "version"),)

    challenge_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("challenges.id", ondelete="CASCADE"), index=True
    )
    version: Mapped[int] = mapped_column(SmallInteger, default=1)
    name: Mapped[str] = mapped_column(String(80))
    days_per_week: Mapped[int] = mapped_column(SmallInteger)
    # Which version of the session rules built this plan; older plans are rebuilt once.
    rules_version: Mapped[int] = mapped_column(SmallInteger, server_default="1")

    challenge: Mapped[Challenge] = relationship(back_populates="plans")
    days: Mapped[list["TrainingDay"]] = relationship(
        order_by="TrainingDay.position", cascade="all, delete-orphan"
    )


class TrainingDay(IdMixin, Base):
    __tablename__ = "training_days"

    plan_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("training_plans.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    weekday: Mapped[int] = mapped_column(SmallInteger)
    title: Mapped[str] = mapped_column(String(80))
    patterns: Mapped[list[str]] = mapped_column(ARRAY(String(30)))


class Exercise(IdMixin, Base):
    __tablename__ = "exercises"

    key: Mapped[str] = mapped_column(String(60), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    pattern: Mapped[str] = mapped_column(String(30), index=True)
    muscles: Mapped[list[str]] = mapped_column(ARRAY(String(40)))
    # Every entry is required; "a/b" means either one will do.
    equipment: Mapped[list[str]] = mapped_column(ARRAY(String(60)))
    level: Mapped[int] = mapped_column(SmallInteger)
    load_kind: Mapped[str] = mapped_column(String(20))
    unit: Mapped[str] = mapped_column(String(10))  # reps, seconds
    rest_seconds: Mapped[int] = mapped_column(SmallInteger)
    description: Mapped[str] = mapped_column(Text)
    technique: Mapped[list[str]] = mapped_column(JSONB)
    caution: Mapped[str] = mapped_column(Text)


class Workout(IdMixin, TimestampMixin, Base):
    __tablename__ = "workouts"
    __table_args__ = (UniqueConstraint("week_id", "scheduled_on"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    week_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("challenge_weeks.id", ondelete="CASCADE"), index=True
    )
    training_day_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("training_days.id", ondelete="SET NULL")
    )
    title: Mapped[str] = mapped_column(String(80))
    scheduled_on: Mapped[date] = mapped_column(index=True)
    status: Mapped[str] = mapped_column(
        String(20), default="planned"
    )  # planned, started, completed
    started_at: Mapped[datetime | None]
    completed_at: Mapped[datetime | None]

    week: Mapped[ChallengeWeek] = relationship(back_populates="workouts")
    exercises: Mapped[list["WorkoutExercise"]] = relationship(
        back_populates="workout", order_by="WorkoutExercise.position", cascade="all, delete-orphan"
    )
    log: Mapped["WorkoutLog | None"] = relationship(
        back_populates="workout", cascade="all, delete-orphan"
    )


class WorkoutExercise(IdMixin, Base):
    __tablename__ = "workout_exercises"
    __table_args__ = (UniqueConstraint("workout_id", "position"),)

    workout_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("workouts.id", ondelete="CASCADE"), index=True
    )
    exercise_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("exercises.id"), index=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    target_sets: Mapped[int] = mapped_column(SmallInteger)
    target_min: Mapped[int] = mapped_column(SmallInteger)
    target_max: Mapped[int] = mapped_column(SmallInteger)
    rest_seconds: Mapped[int] = mapped_column(SmallInteger)

    workout: Mapped[Workout] = relationship(back_populates="exercises")
    exercise: Mapped[Exercise] = relationship()
    sets: Mapped[list["WorkoutSet"]] = relationship(
        back_populates="workout_exercise",
        order_by="WorkoutSet.set_number",
        cascade="all, delete-orphan",
    )


class WorkoutSet(IdMixin, TimestampMixin, Base):
    """A set the user actually performed."""

    __tablename__ = "workout_sets"
    __table_args__ = (
        UniqueConstraint("workout_exercise_id", "set_number"),
        CheckConstraint("amount >= 0", name="amount"),
        CheckConstraint("weight_kg IS NULL OR weight_kg >= 0", name="weight"),
    )

    workout_exercise_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("workout_exercises.id", ondelete="CASCADE"), index=True
    )
    set_number: Mapped[int] = mapped_column(SmallInteger)
    amount: Mapped[int]  # reps or seconds, following Exercise.unit
    weight_kg: Mapped[float | None]

    workout_exercise: Mapped[WorkoutExercise] = relationship(back_populates="sets")


class WorkoutLog(IdMixin, TimestampMixin, Base):
    __tablename__ = "workout_logs"

    workout_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("workouts.id", ondelete="CASCADE"), unique=True
    )
    duration_minutes: Mapped[int] = mapped_column(SmallInteger)
    effort: Mapped[int] = mapped_column(SmallInteger)  # 1 easy to 5 maximal
    energy: Mapped[int] = mapped_column(SmallInteger)  # 1 to 5
    had_pain: Mapped[bool] = mapped_column(default=False)
    notes: Mapped[str] = mapped_column(Text, default="")

    workout: Mapped[Workout] = relationship(back_populates="log")


class WeeklyReview(IdMixin, TimestampMixin, Base):
    __tablename__ = "weekly_reviews"

    user_id: Mapped[uuid.UUID] = user_fk()
    week_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("challenge_weeks.id", ondelete="CASCADE"), unique=True
    )
    # False when the week closed without feedback and only logged data was used.
    submitted_by_user: Mapped[bool] = mapped_column(default=False)
    energy: Mapped[int | None] = mapped_column(SmallInteger)
    recovery: Mapped[int | None] = mapped_column(SmallInteger)
    difficulty: Mapped[int | None] = mapped_column(SmallInteger)
    journal: Mapped[str] = mapped_column(Text, default="")
    metrics: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    decision: Mapped[str] = mapped_column(String(20))
    reasons: Mapped[list[str]] = mapped_column(JSONB, default=list)

    week: Mapped[ChallengeWeek] = relationship(back_populates="review")
