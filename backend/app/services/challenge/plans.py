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
    WARM_UP_MINUTES,
    Target,
    estimated_seconds,
    lighter_phase,
    prescribe,
)
from app.services.training.selection import candidates, choose, owned_equipment
from app.services.training.splits import SESSION_ORDER, SPLITS, prioritised_patterns

FULLEST_PHASE = 4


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


def _patterns_that_fit(
    ctx: UserContext, patterns: list[str], pools: dict[str, list[Exercise]]
) -> list[str]:
    """Keeps patterns in priority order while the fullest phase still fits the session length."""
    budget = (ctx.profile.session_minutes - WARM_UP_MINUTES) * 60
    kept: list[str] = []
    for pattern in patterns:
        if len(pools[pattern]) <= kept.count(pattern):
            continue
        slowest = max(
            estimated_seconds(
                prescribe(
                    pattern, e.unit, e.rest_seconds, phase=FULLEST_PHASE,
                    experience=ctx.profile.experience, policy=ctx.policy,
                ),
                e.unit,
            )
            for e in pools[pattern][:3]
        )  # fmt: skip
        if slowest > budget and len(kept) >= 2:
            continue
        kept.append(pattern)
        budget -= slowest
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
        name=name, days_per_week=ctx.profile.days_per_week, version=len(challenge.plans) + 1
    )
    for position, (weekday, template) in enumerate(
        zip(ctx.profile.training_weekdays, templates, strict=True)
    ):
        patterns = _patterns_that_fit(ctx, prioritised_patterns(template, goals), pools)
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
) -> None:
    taken = {w.scheduled_on for w in week.workouts}
    seen: Counter[str] = Counter()
    for day in plan.days:
        scheduled_on = week.starts_on + timedelta(days=day.weekday)
        workout = Workout(
            user_id=ctx.user.id, training_day_id=day.id, title=day.title, scheduled_on=scheduled_on
        )
        used: set[str] = set()
        for pattern in day.patterns:
            exercise = choose(
                pools[pattern], occurrence=seen[pattern], phase=week.phase, used=used
            )
            seen[pattern] += 1
            if exercise is None:
                continue
            used.add(exercise.key)
            target = week_target(ctx, week, exercise)
            workout.exercises.append(
                WorkoutExercise(
                    position=len(workout.exercises),
                    exercise=exercise,
                    target_sets=target.sets,
                    target_min=target.minimum,
                    target_max=target.maximum,
                    rest_seconds=target.rest_seconds,
                )
            )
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
    pools = _pools(db, ctx)
    plan = _add_training_plan(db, ctx, challenge, pools)
    for week in challenge.weeks:
        _fill_week(ctx, week, plan, pools, ctx.today)
    db.commit()
    return challenge


def rebuild_upcoming(db: Session, ctx: UserContext) -> None:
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
            _fill_week(ctx, week, plan, pools, ctx.today)
    db.commit()


def apply_adaptation(
    ctx: UserContext, previous: ChallengeWeek, week: ChallengeWeek, decision: str, reasons: list[str]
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
        if workout.status != "planned":
            continue
        for item in workout.exercises:
            target = week_target(ctx, week, item.exercise)
            item.target_sets = target.sets
            item.target_min = target.minimum
            item.target_max = target.maximum


def stop_challenge(db: Session, ctx: UserContext) -> Challenge:
    challenge = active_challenge(db, ctx.user.id)
    if not challenge:
        raise NotFound("You don't have an active challenge.")
    challenge.status = "stopped"
    db.commit()
    return challenge
