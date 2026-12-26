from datetime import date, timedelta

from app.api.deps import UserContext
from app.models import Challenge, ChallengeWeek
from app.schemas.training import ChallengeOut, ChallengeWeekOut, PhaseOut
from app.services.challenge.phases import PHASES, TOTAL_WEEKS


def current_week_number(challenge: Challenge, today: date) -> int:
    """0 before the start, then 1 to 20."""
    return max(0, min(TOTAL_WEEKS, (today - challenge.start_date).days // 7 + 1))


def week_out(week: ChallengeWeek, today: date) -> ChallengeWeekOut:
    ends_on = week.starts_on + timedelta(days=6)
    return ChallengeWeekOut(
        number=week.number,
        phase=week.phase,
        starts_on=week.starts_on,
        ends_on=ends_on,
        is_deload=week.is_deload,
        status="done" if ends_on < today else "upcoming" if week.starts_on > today else "current",
        planned=len(week.workouts),
        completed=sum(w.status == "completed" for w in week.workouts),
        adaptation=week.adaptation,
        adaptation_reasons=week.adaptation_reasons,
    )


def challenge_out(ctx: UserContext, challenge: Challenge) -> ChallengeOut:
    plan = challenge.plans[-1]
    return ChallengeOut(
        id=challenge.id,
        status=challenge.status,
        start_date=challenge.start_date,
        end_date=challenge.start_date + timedelta(weeks=TOTAL_WEEKS, days=-1),
        current_week=current_week_number(challenge, ctx.today),
        split_name=plan.name,
        days_per_week=plan.days_per_week,
        phases=[PhaseOut.model_validate(p) for p in PHASES],
        weeks=[week_out(w, ctx.today) for w in challenge.weeks],
        notices=list(ctx.policy.notices),
    )
