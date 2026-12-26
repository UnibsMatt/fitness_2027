"""Weekly evaluation: collects the evidence, stores the review and adapts the next week."""

import uuid
from collections.abc import Iterable
from datetime import timedelta
from statistics import fmean

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.errors import Conflict, NotFound
from app.models import Challenge, ChallengeWeek, RecoveryLog, WeeklyReview
from app.repositories import workouts as repo
from app.schemas.training import ReviewInput, ReviewMetrics, ReviewScreenOut, WeeklyReviewOut
from app.services.challenge.adaptation import WeekEvidence, decide
from app.services.challenge.plans import apply_adaptation, current_challenge
from app.services.challenge.presenter import week_out
from app.services.nutrition import presenter as meals


def average(values: Iterable[float | None]) -> float | None:
    known = [v for v in values if v is not None]
    return round(fmean(known), 2) if known else None


def lowest(*values: float | None) -> float | None:
    return min((v for v in values if v is not None), default=None)


def measure(db: Session, ctx: UserContext, week: ChallengeWeek) -> ReviewMetrics:
    end = week.starts_on + timedelta(days=6)
    workouts = repo.between(db, ctx.user.id, week.starts_on, end)
    workouts = [w for w in workouts if w.week_id == week.id]
    done = [w for w in workouts if w.status == "completed"]
    logs = [w.log for w in done if w.log]
    recovery = list(
        db.scalars(
            select(RecoveryLog).where(
                RecoveryLog.user_id == ctx.user.id, RecoveryLog.day.between(week.starts_on, end)
            )
        )
    )
    target = sum(e.target_sets for w in done for e in w.exercises)
    logged = sum(min(len(e.sets), e.target_sets) for w in done for e in w.exercises)
    return ReviewMetrics(
        planned=len(workouts),
        completed=len(done),
        missed=sum(w.status != "completed" and w.scheduled_on < ctx.today for w in workouts),
        set_completion=round(logged / target, 3) if target else None,
        avg_effort=average(log.effort for log in logs),
        avg_energy=average([*(log.energy for log in logs), *(r.energy for r in recovery)]),
        avg_recovery=average(r.recovery for r in recovery),
        avg_sleep=average(r.sleep_hours for r in recovery),
        meal_adherence=meals.adherence(db, ctx.user.id, week.starts_on, min(end, ctx.today)),
        pain_reported=any(log.had_pain for log in logs),
        volume_kg=round(sum(repo.workout_volume(w) for w in done), 1),
    )


def record(
    db: Session, ctx: UserContext, challenge: Challenge, week: ChallengeWeek,
    feedback: ReviewInput | None,
) -> WeeklyReview:  # fmt: skip
    """Stores the review and adapts the following week. Does not commit."""
    metrics = measure(db, ctx, week)
    outcome = decide(
        WeekEvidence(
            planned=metrics.planned,
            completed=metrics.completed,
            set_completion=metrics.set_completion,
            effort=metrics.avg_effort,
            energy=lowest(metrics.avg_energy, feedback and feedback.energy),
            recovery=lowest(metrics.avg_recovery, feedback and feedback.recovery),
            sleep_hours=metrics.avg_sleep,
            difficulty=feedback.difficulty if feedback else None,
            pain_reported=metrics.pain_reported,
        )
    )
    review = week.review
    if review is None:
        review = WeeklyReview(user_id=ctx.user.id)
        week.review = review
    if feedback:
        review.submitted_by_user = True
        for name, value in feedback.model_dump().items():
            setattr(review, name, value)
    review.metrics = metrics.model_dump()
    review.decision = outcome.decision
    review.reasons = outcome.reasons
    following = next((w for w in challenge.weeks if w.number == week.number + 1), None)
    if following:
        apply_adaptation(ctx, week, following, outcome.decision, outcome.reasons)
    return review


def can_submit(ctx: UserContext, week: ChallengeWeek) -> bool:
    """From the week's Sunday, or once every session is done, until the following week ends."""
    if ctx.today < week.starts_on or ctx.today >= week.starts_on + timedelta(days=14):
        return False
    all_done = bool(week.workouts) and all(w.status == "completed" for w in week.workouts)
    return all_done or ctx.today >= week.starts_on + timedelta(days=6)


def _find(db: Session, ctx: UserContext, number: int) -> tuple[Challenge, ChallengeWeek]:
    challenge = current_challenge(db, ctx.user.id)
    week = next((w for w in challenge.weeks if w.number == number), None) if challenge else None
    if not week:
        raise NotFound("That week isn't part of your challenge.")
    return challenge, week


def review_out(review: WeeklyReview) -> WeeklyReviewOut:
    return WeeklyReviewOut(
        week_number=review.week.number,
        submitted_by_user=review.submitted_by_user,
        energy=review.energy,
        recovery=review.recovery,
        difficulty=review.difficulty,
        journal=review.journal,
        metrics=ReviewMetrics.model_validate(review.metrics),
        decision=review.decision,
        reasons=review.reasons,
    )


def screen(db: Session, ctx: UserContext, number: int) -> ReviewScreenOut:
    challenge, week = _find(db, ctx, number)
    following = next((w for w in challenge.weeks if w.number == number + 1), None)
    return ReviewScreenOut(
        week=week_out(week, ctx.today),
        can_submit=challenge.status != "stopped" and can_submit(ctx, week),
        metrics=measure(db, ctx, week),
        review=review_out(week.review) if week.review else None,
        next_week=week_out(following, ctx.today) if following else None,
    )


def submit(db: Session, ctx: UserContext, number: int, feedback: ReviewInput) -> ReviewScreenOut:
    challenge, week = _find(db, ctx, number)
    if challenge.status == "stopped" or not can_submit(ctx, week):
        raise Conflict("This week can't be reviewed right now.")
    record(db, ctx, challenge, week, feedback)
    db.commit()
    return screen(db, ctx, number)


def list_reviews(
    db: Session, user_id: uuid.UUID, challenge: Challenge | None
) -> list[WeeklyReviewOut]:
    if not challenge:
        return []
    rows = db.scalars(
        select(WeeklyReview)
        .join(ChallengeWeek)
        .where(WeeklyReview.user_id == user_id, ChallengeWeek.challenge_id == challenge.id)
        .order_by(ChallengeWeek.number.desc())
    )
    return [review_out(r) for r in rows]
