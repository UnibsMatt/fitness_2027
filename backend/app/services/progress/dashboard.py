from datetime import timedelta

from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.models import Challenge
from app.repositories import workouts as repo
from app.schemas.tracking import DashboardChallenge, DashboardOut, DashboardWeek
from app.schemas.user import PolicyOut
from app.services.challenge import plans, reviews
from app.services.challenge.phases import PHASES
from app.services.challenge.presenter import current_week_number, week_out
from app.services.nutrition import presenter as meals
from app.services.nutrition import shopping
from app.services.progress.logs import read_log
from app.services.training import workouts


def _challenge(ctx: UserContext, challenge: Challenge) -> DashboardChallenge:
    number = current_week_number(challenge, ctx.today)
    week = challenge.weeks[max(number, 1) - 1]
    return DashboardChallenge(
        status=challenge.status,
        current_week=number,
        phase=week.phase,
        phase_name=PHASES[week.phase - 1].name,
        is_deload=week.is_deload,
        weeks=[week_out(w, ctx.today) for w in challenge.weeks],
    )


def _review_due(ctx: UserContext, challenge: Challenge) -> int | None:
    number = current_week_number(challenge, ctx.today)
    for week in challenge.weeks[max(0, number - 2) : number]:
        reviewed = week.review and week.review.submitted_by_user
        if not reviewed and reviews.can_submit(ctx, week):
            return week.number
    return None


def build(db: Session, ctx: UserContext) -> DashboardOut:
    today = ctx.today
    monday = monday_of(today)
    challenge = plans.active_challenge(db, ctx.user.id)
    upcoming = (
        repo.between(db, ctx.user.id, monday, today + timedelta(days=13)) if challenge else []
    )
    upcoming = [w for w in upcoming if w.week.challenge_id == challenge.id]
    this_week = [w for w in upcoming if w.scheduled_on < monday + timedelta(days=7)]
    todays = next((w for w in upcoming if w.scheduled_on == today), None)
    following = next(
        (w for w in upcoming if w.scheduled_on > today and w.status == "planned"), None
    )
    done = sum(w.status == "completed" for w in this_week)
    training_days = {w.scheduled_on for w in this_week}
    week_days = [monday + timedelta(days=n) for n in range(7)]
    todays_meals, nutrition = meals.meals_for_day(db, ctx, today)
    total, checked = shopping.counts(db, ctx.user.id, monday)
    return DashboardOut(
        date=today,
        first_name=ctx.profile.first_name,
        policy=PolicyOut.model_validate(ctx.policy),
        challenge=_challenge(ctx, challenge) if challenge else None,
        workout=workouts.detail(db, ctx, todays) if todays else None,
        next_workout=workouts.summary(following, today) if following else None,
        meals=todays_meals,
        nutrition=nutrition,
        log=read_log(db, ctx, today),
        week=DashboardWeek(
            planned=len(this_week),
            completed=done,
            remaining=sum(w.status != "completed" and w.scheduled_on >= today for w in this_week),
            rest_days=[d for d in week_days if d >= today and d not in training_days],
            shopping_total=total,
            shopping_checked=checked,
        ),
        review_due=_review_due(ctx, challenge) if challenge else None,
    )
