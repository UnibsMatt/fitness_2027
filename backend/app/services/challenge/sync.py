"""Moves a challenge along with the calendar.

Runs hourly for everyone and whenever a user opens the app, and does nothing when all is current.
"""

import logging
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import UserContext, user_context
from app.core.clock import monday_of
from app.db.session import session_factory
from app.models import Challenge, User
from app.repositories import workouts as repo
from app.services.challenge import plans, reviews
from app.services.challenge.presenter import current_week_number
from app.services.notifications import notify
from app.services.nutrition import planner

logger = logging.getLogger("app.sync")
SUNDAY = 6


def _close_finished_weeks(db: Session, ctx: UserContext, challenge: Challenge) -> None:
    for week in challenge.weeks:
        if week.starts_on + timedelta(days=7) <= ctx.today and week.review is None:
            reviews.record(db, ctx, challenge, week, None)
    last = challenge.weeks[-1]
    if last.starts_on + timedelta(days=7) <= ctx.today:
        challenge.status = "completed"
        notify(db, ctx, "report", str(challenge.id), "Your 20-week report is ready",
               "See how far you've come.", "/progress/report")  # fmt: skip
    db.commit()


def _plan_meals(db: Session, ctx: UserContext, monday: date) -> None:
    planner.ensure_plan(db, ctx, monday)
    notify(db, ctx, "meal_plan", str(monday), "Your weekly meal plan is ready",
           f"Seven days of meals from {monday:%d %B}.", "/nutrition")  # fmt: skip


def _remind(db: Session, ctx: UserContext, challenge: Challenge) -> None:
    yesterday = ctx.today - timedelta(days=1)
    for workout in repo.between(db, ctx.user.id, yesterday, ctx.today):
        if workout.week.challenge_id != challenge.id or workout.status == "completed":
            continue
        link = f"/training/workouts/{workout.id}"
        if workout.scheduled_on == ctx.today:
            notify(db, ctx, "workout", str(ctx.today), "Today's workout is ready",
                   workout.title, link)  # fmt: skip
        else:
            notify(db, ctx, "log_workout", str(yesterday), "Did you train yesterday?",
                   f"Log {workout.title.lower()}, or leave it. Rest counts too.", link)  # fmt: skip
    number = current_week_number(challenge, ctx.today)
    if number and ctx.today.weekday() == SUNDAY:
        week = challenge.weeks[number - 1]
        if not (week.review and week.review.submitted_by_user):
            notify(db, ctx, "weekly_review", str(week.id), f"Week {number} review is available",
                   "Two minutes now shape next week's plan.", f"/review/{number}")  # fmt: skip


def sync_user(db: Session, ctx: UserContext) -> None:
    challenge = plans.active_challenge(db, ctx.user.id)
    if not challenge:
        return
    try:
        _close_finished_weeks(db, ctx, challenge)
        if challenge.status != "active":
            return
        plans.upgrade(db, ctx, challenge)
        monday = monday_of(ctx.today)
        _plan_meals(db, ctx, max(monday, challenge.start_date))
        if ctx.today.weekday() == SUNDAY and challenge.start_date <= ctx.today:
            following = monday + timedelta(days=7)
            _plan_meals(db, ctx, following)
            notify(db, ctx, "sunday_prep", str(following), "Your Sunday prep checklist is ready",
                   "Cook ahead now for easier weekdays.", "/prep")  # fmt: skip
        _remind(db, ctx, challenge)
        db.commit()
    except IntegrityError:
        # Another request for the same user did this work first.
        db.rollback()


def sync_everyone() -> None:
    with session_factory()() as db:
        user_ids = list(
            db.scalars(select(Challenge.user_id).where(Challenge.status == "active").distinct())
        )
    for user_id in user_ids:
        try:
            with session_factory()() as db:
                sync_user(db, user_context(db.get(User, user_id)))
        except Exception:
            logger.exception("Sync failed for one user")
