import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import Field

from app.schemas.common import Input, Schema

Score = Annotated[int, Field(ge=1, le=5)]
Decision = Literal["recover", "hold", "progress"]


class ExerciseOut(Schema):
    id: uuid.UUID
    key: str
    name: str
    pattern: str
    muscles: list[str]
    equipment: list[str]
    level: int
    load_kind: str
    unit: str
    description: str
    technique: list[str]
    caution: str
    available: bool = True


class ExerciseDetailOut(ExerciseOut):
    alternatives: list[ExerciseOut]


class WorkoutSummaryOut(Schema):
    id: uuid.UUID
    title: str
    scheduled_on: date
    status: Literal["planned", "started", "completed", "missed"]
    week_number: int
    phase: int
    is_deload: bool
    exercise_count: int
    set_count: int
    completed_sets: int
    estimated_minutes: int


class SetOut(Schema):
    set_number: int
    amount: int
    weight_kg: float | None


class PreviousOut(Schema):
    date: date
    sets: list[SetOut]


class WorkoutExerciseOut(Schema):
    id: uuid.UUID
    position: int
    exercise: ExerciseOut
    target_sets: int
    target_min: int
    target_max: int
    rest_seconds: int
    suggested_weight_kg: float | None
    suggestion: str
    previous: PreviousOut | None
    sets: list[SetOut]


class WorkoutLogIO(Schema):
    duration_minutes: int = Field(ge=1, le=600)
    effort: Score
    energy: Score
    had_pain: bool = False
    notes: str = Field(default="", max_length=2000)


class WorkoutOut(WorkoutSummaryOut):
    started_at: datetime | None
    completed_at: datetime | None
    exercises: list[WorkoutExerciseOut]
    log: WorkoutLogIO | None
    notices: list[str]


class SetInput(Input):
    amount: int = Field(ge=0, le=3600)
    weight_kg: float | None = Field(default=None, ge=0, le=500)


class ReplaceExerciseInput(Input):
    exercise_id: uuid.UUID
    apply_to: Literal["this", "remaining"] = "this"


class ScheduleInput(Input):
    scheduled_on: date


class StartChallengeInput(Input):
    start: Literal["this_week", "next_monday"]


class PhaseOut(Schema):
    number: int
    name: str
    summary: str
    goals: list[str]


class ChallengeWeekOut(Schema):
    number: int
    phase: int
    starts_on: date
    ends_on: date
    is_deload: bool
    status: Literal["done", "current", "upcoming"]
    planned: int
    completed: int
    adaptation: Decision | None
    adaptation_reasons: list[str]


class ChallengeOut(Schema):
    id: uuid.UUID
    status: Literal["active", "completed", "stopped"]
    start_date: date
    end_date: date
    current_week: int
    split_name: str
    days_per_week: int
    phases: list[PhaseOut]
    weeks: list[ChallengeWeekOut]
    notices: list[str]


class ReviewMetrics(Schema):
    planned: int
    completed: int
    missed: int
    set_completion: float | None
    avg_effort: float | None
    avg_energy: float | None
    avg_recovery: float | None
    avg_sleep: float | None
    meal_adherence: float | None
    pain_reported: bool
    volume_kg: float


class ReviewInput(Input):
    energy: Score
    recovery: Score
    difficulty: Score
    journal: str = Field(default="", max_length=5000)


class WeeklyReviewOut(Schema):
    week_number: int
    submitted_by_user: bool
    energy: int | None
    recovery: int | None
    difficulty: int | None
    journal: str
    metrics: ReviewMetrics
    decision: Decision
    reasons: list[str]


class ReviewScreenOut(Schema):
    week: ChallengeWeekOut
    can_submit: bool
    metrics: ReviewMetrics
    review: WeeklyReviewOut | None
    next_week: ChallengeWeekOut | None


class PhaseReportOut(Schema):
    number: int
    name: str
    planned: int
    completed: int
    avg_recovery: float | None


class ImprovementOut(Schema):
    exercise: str
    unit: str
    first_amount: int
    first_weight_kg: float | None
    last_amount: int
    last_weight_kg: float | None


class JournalOut(Schema):
    week_number: int
    text: str


class FinalReportOut(Schema):
    is_final: bool
    weeks_done: int
    planned: int
    completed: int
    total_volume_kg: float
    total_minutes: int
    phases: list[PhaseReportOut]
    improvements: list[ImprovementOut]
    meal_adherence: float | None
    journal: list[JournalOut]
    highlights: list[str]
