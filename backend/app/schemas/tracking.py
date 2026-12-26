import uuid
from datetime import date, datetime

from pydantic import Field

from app.schemas.common import Input, Schema, Translated
from app.schemas.nutrition import MealOut, NutritionOut
from app.schemas.training import ChallengeWeekOut, ExerciseOut, Score, WorkoutOut, WorkoutSummaryOut
from app.schemas.user import PolicyOut


class NotificationOut(Schema):
    id: uuid.UUID
    kind: str
    title: Translated
    body: Translated
    link: str
    read: bool
    created_at: datetime


class NotificationsOut(Schema):
    unread: int
    items: list[NotificationOut]


class DailyLogInput(Input):
    water_ml: int = Field(default=0, ge=0, le=10000)
    notes: str = Field(default="", max_length=3000)
    weight_kg: float | None = Field(default=None, ge=30, le=350)
    waist_cm: float | None = Field(default=None, ge=40, le=250)
    sleep_hours: float | None = Field(default=None, ge=0, le=24)
    energy: Score | None = None
    recovery: Score | None = None
    soreness: Score | None = None


class DailyLogOut(DailyLogInput):
    date: date


class DashboardChallenge(Schema):
    status: str
    current_week: int
    phase: int
    phase_name: Translated
    is_deload: bool
    weeks: list[ChallengeWeekOut]


class DashboardWeek(Schema):
    planned: int
    completed: int
    remaining: int
    rest_days: list[date]
    shopping_total: int
    shopping_checked: int


class DashboardOut(Schema):
    date: date
    first_name: str
    policy: PolicyOut
    challenge: DashboardChallenge | None
    workout: WorkoutOut | None
    next_workout: WorkoutSummaryOut | None
    meals: list[MealOut]
    nutrition: NutritionOut | None
    log: DailyLogOut
    week: DashboardWeek
    review_due: int | None


class ProgressWeek(Schema):
    number: int
    phase: int
    planned: int
    completed: int
    volume_kg: float
    meal_adherence: float | None


class RecoveryPoint(Schema):
    date: date
    sleep_hours: float | None
    energy: int | None
    recovery: int | None


class Habit(Schema):
    key: str
    label: Translated
    rate: float


class PersonalRecord(Schema):
    exercise_id: uuid.UUID
    exercise: str
    best_weight_kg: float | None
    best_amount: int
    unit: str
    date: date


class ExerciseRef(Schema):
    id: uuid.UUID
    name: str


class BodyPoint(Schema):
    date: date
    weight_kg: float | None
    waist_cm: float | None


class ProgressOverviewOut(Schema):
    weeks: list[ProgressWeek]
    recovery: list[RecoveryPoint]
    habits: list[Habit]
    records: list[PersonalRecord]
    exercises: list[ExerciseRef]
    body: list[BodyPoint]
    streak_weeks: int


class ExerciseSession(Schema):
    date: date
    week_number: int
    best_weight_kg: float | None
    best_amount: int
    volume_kg: float


class ExerciseHistoryOut(Schema):
    exercise: ExerciseOut
    sessions: list[ExerciseSession]
