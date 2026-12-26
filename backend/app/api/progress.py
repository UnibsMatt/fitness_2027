import uuid
from datetime import date

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.schemas.tracking import (
    DailyLogInput,
    DailyLogOut,
    DashboardOut,
    ExerciseHistoryOut,
    ProgressOverviewOut,
)
from app.services.challenge import sync
from app.services.progress import dashboard, logs, overview

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/dashboard")
def read_dashboard(ctx: Context, db: Db) -> DashboardOut:
    sync.sync_user(db, ctx)
    return dashboard.build(db, ctx)


@router.get("/logs/{day}")
def read_log(day: date, ctx: Context, db: Db) -> DailyLogOut:
    return logs.read_log(db, ctx, day)


@router.put("/logs/{day}")
def save_log(day: date, body: DailyLogInput, ctx: Context, db: Db) -> DailyLogOut:
    return logs.save_log(db, ctx, day, body)


@router.get("/overview")
def read_overview(ctx: Context, db: Db) -> ProgressOverviewOut:
    return overview.overview(db, ctx)


@router.get("/exercises/{exercise_id}")
def read_exercise(exercise_id: uuid.UUID, ctx: Context, db: Db) -> ExerciseHistoryOut:
    return overview.exercise_history(db, ctx, exercise_id)
