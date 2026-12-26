"""Creates the 20-week calendar and rebuilds the part that hasn't happened yet."""

import uuid
from collections import Counter
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.clock import monday_of
from app.core.errors import Conflict, NotFound
from app.models import (
    Challenge,
    ChallengeWeek,
    Exercise,
    FitnessGoal,
    TrainingDay,
    TrainingPlan,
    Workout,
    WorkoutExercise,
)
from app.services.challenge.phases import TOTAL_WEEKS, is_deload, phase_of
from app.services.training.prescription import (
    MINIMUM_CARDIO_SECONDS,
    WARM_UP_MINUTES,
    SessionItem,
    Target,
    balance,
    cardio_reserve,
    estimated_seconds,
    lighter_phase,
    prescribe,
)
from app.services.training.selection import candidates, choose, owned_equipment
from app.services.training.splits import SESSION_ORDER, SPLITS, fixed_patterns, prioritised_patterns

FULLEST_PHASE = 4
RULES_VERSION = 2  # 2: gym sessions of 90 minutes or more, with abs and cardio every time


def current_challenge(db: Session, user_id: uuid.UUID) -> Challenge | None:
    """The active challenge, or else the most recent one."""
    return db.scalar(
        select(Challenge)
        .where(Challenge.user_id == user_id)
        .order_by((Challenge.status == "active").desc(), Challenge.created_at.desc())
        .limit(1)
    )


def active_challenge(db: Session, user_id: uuid.UUID) -> Challenge | None:
    challenge = current_challenge(db, user_id)
    return challenge if challenge and challenge.status == "active" else None


def week_target(ctx: UserContext, week: ChallengeWeek, exercise: Exercise) -> Target:
    return prescribe(
        exercise.pattern,
        exercise.unit,
        exercise.rest_seconds,
        phase=week.prescription_phase,
        experience=ctx.profile.experience,
        policy=ctx.policy,
        deload=week.is_deload,
        recover=week.adaptation == "recover",
    )


def fit_session(ctx: UserContext, week: ChallengeWeek, workout: Workout) -> None:
    """Gives every exercise this week's target, then fills the session to its chosen length."""
    items = [
        SessionItem(e.exercise.pattern, e.exercise.unit, week_target(ctx, week, e.exercise))
        for e in workout.exercises
    ]
    balance(items, ctx.profile.session_minutes, ctx.policy.maximum_cardio_seconds)
    for exercise, item in zip(workout.exercises, items, strict=True):
        exercise.target_sets = item.target.sets
        exercise.target_min = item.target.minimum
        exercise.target_max = item.target.maximum
        exercise.rest_seconds = item.target.rest_seconds


def _patterns_that_fit(
    ctx: UserContext,
    patterns: list[str],
    pools: dict[str, list[Exercise]],
    *,
    endurance: bool = False,
) -> list[str]:
    """Keeps patterns in priority order while the fullest phase still fits the session length."""
    minutes = ctx.profile.session_minutes
    budget = (minutes - WARM_UP_MINUTES) * 60

    def slowest(pattern: str) -> int:
        return max(
            estimated_seconds(
                prescribe(
                    pattern, e.unit, e.rest_seconds, phase=FULLEST_PHASE,
                    experience=ctx.profile.experience, policy=ctx.policy,
                ),
                e.unit,
            )
            for e in pools[pattern][:3]
        )  # fmt: skip

    fixed = fixed_patterns(minutes)
    kept = list(fixed)
    budget -= sum(slowest(p) for p in fixed)
    budget -= cardio_reserve(minutes, endurance=endurance) - MINIMUM_CARDIO_SECONDS
    for pattern in patterns:
        if len(pools[pattern]) <= kept.count(pattern):
            continue
        seconds = slowest(pattern)
        if seconds > budget and len(kept) > len(fixed):
            continue
        kept.append(pattern)
        budget -= seconds
    return sorted(kept, key=SESSION_ORDER.index)


def _pools(db: Session, ctx: UserContext) -> dict[str, list[Exercise]]:
    library = list(db.scalars(select(Exercise)))
    equipment = owned_equipment(ctx.profile)
    return {p: candidates(library, p, equipment, ctx.policy) for p in SESSION_ORDER}


def _add_training_plan(
    db: Session, ctx: UserContext, challenge: Challenge, pools: dict[str, list[Exercise]]
) -> TrainingPlan:
    name, templates = SPLITS[ctx.profile.days_per_week]
    goals = list(db.scalars(select(FitnessGoal.kind).where(FitnessGoal.user_id == ctx.user.id)))
    plan = TrainingPlan(
        name=name,
        days_per_week=ctx.profile.days_per_week,
        version=len(challenge.plans) + 1,
        rules_version=RULES_VERSION,
    )
    for position, (weekday, template) in enumerate(
        zip(ctx.profile.training_weekdays, templates, strict=True)
    ):
        patterns = _patterns_that_fit(
            ctx, prioritised_patterns(template, goals), pools, endurance="endurance" in goals
        )
        plan.days.append(
            TrainingDay(position=position, weekday=weekday, title=template.title, patterns=patterns)
        )
    challenge.plans.append(plan)
    db.flush()
    return plan


def _fill_week(
    ctx: UserContext,
    week: ChallengeWeek,
    plan: TrainingPlan,
    pools: dict[str, list[Exercise]],
    not_before: date,
    moved: dict[tuple[int, int], date] | None = None,
) -> None:
    taken = {w.scheduled_on for w in week.workouts}
    seen: Counter[str] = Counter()
    for day in plan.days:
        usual_day = week.starts_on + timedelta(days=day.weekday)
        scheduled_on = (moved or {}).get((week.number, day.position), usual_day)
        workout = Workout(
            user_id=ctx.user.id, training_day_id=day.id, title=day.title, scheduled_on=scheduled_on
        )
        used: set[str] = set()
        for pattern in day.patterns:
            exercise = choose(pools[pattern], occurrence=seen[pattern], phase=week.phase, used=used)
            seen[pattern] += 1
            if exercise is None:
                continue
            used.add(exercise.key)
            workout.exercises.append(
                WorkoutExercise(position=len(workout.exercises), exercise=exercise)
            )
        fit_session(ctx, week, workout)
        if scheduled_on >= not_before and scheduled_on not in taken:
            week.workouts.append(workout)


def start_challenge(db: Session, ctx: UserContext, start: str) -> Challenge:
    if active_challenge(db, ctx.user.id):
        raise Conflict("You already have an active challenge.")
    monday = monday_of(ctx.today)
    if start == "next_monday":
        monday += timedelta(days=7)
    challenge = Challenge(user_id=ctx.user.id, start_date=monday)
    db.add(challenge)
    for number in range(1, TOTAL_WEEKS + 1):
        phase = phase_of(number)
        challenge.weeks.append(
            ChallengeWeek(
                number=number,
                phase=phase,
                prescription_phase=phase,
                starts_on=monday + timedelta(weeks=number - 1),
                is_deload=is_deload(number),
            )
        )
    _apply_minimum_length(ctx)
    pools = _pools(db, ctx)
    plan = _add_training_plan(db, ctx, challenge, pools)
    for week in challenge.weeks:
        _fill_week(ctx, week, plan, pools, ctx.today)
    db.commit()
    return challenge


def _apply_minimum_length(ctx: UserContext) -> None:
    """Profiles saved before gym sessions had a minimum length may still ask for less."""
    ctx.profile.session_minutes = max(
        ctx.profile.session_minutes, ctx.policy.minimum_session_minutes
    )


def upgrade(db: Session, ctx: UserContext, challenge: Challenge) -> None:
    """Rebuilds the untouched workouts once when the plan was made with older session rules."""
    if challenge.plans[-1].rules_version >= RULES_VERSION:
        return
    _apply_minimum_length(ctx)
    positions = {day.id: day.position for plan in challenge.plans for day in plan.days}
    moved = {
        (week.number, positions[w.training_day_id]): w.scheduled_on
        for week in challenge.weeks
        for w in week.workouts
        if w.status == "planned" and w.training_day_id in positions
    }
    rebuild_upcoming(db, ctx, moved)


def rebuild_upcoming(
    db: Session, ctx: UserContext, moved: dict[tuple[int, int], date] | None = None
) -> None:
    """After a profile change: replaces untouched workouts from today on, keeps everything else."""
    challenge = active_challenge(db, ctx.user.id)
    if not challenge:
        return
    pools = _pools(db, ctx)
    for week in challenge.weeks:
        week.workouts = [
            w for w in week.workouts if w.status != "planned" or w.scheduled_on < ctx.today
        ]
    db.flush()
    plan = _add_training_plan(db, ctx, challenge, pools)
    for week in challenge.weeks:
        if week.starts_on + timedelta(days=7) > ctx.today:
            _fill_week(ctx, week, plan, pools, ctx.today, moved)
    db.commit()


def apply_adaptation(
    ctx: UserContext,
    previous: ChallengeWeek,
    week: ChallengeWeek,
    decision: str,
    reasons: list[str],
) -> None:
    """Adjusts the untouched workouts of `week`. Only "progress" may move to a harder phase."""
    week.adaptation = decision
    week.adaptation_reasons = reasons
    week.prescription_phase = (
        week.phase
        if decision == "progress"
        else lighter_phase(week.phase, previous.prescription_phase)
    )
    for workout in week.workouts:
        if workout.status == "planned":
            fit_session(ctx, week, workout)


def stop_challenge(db: Session, ctx: UserContext) -> Challenge:
    challenge = active_challenge(db, ctx.user.id)
    if not challenge:
        raise NotFound("You don't have an active challenge.")
    challenge.status = "stopped"
    db.commit()
    return challenge
