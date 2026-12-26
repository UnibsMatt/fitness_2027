from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.content import exercise_name
from app.core.errors import NotFound
from app.models import RecoveryLog, Workout, WorkoutExercise
from app.repositories import workouts as repo
from app.schemas.training import FinalReportOut, ImprovementOut, JournalOut, PhaseReportOut
from app.services.challenge.phases import PHASES
from app.services.challenge.plans import current_challenge
from app.services.challenge.reviews import average
from app.services.nutrition import presenter as meals


def _improvements(workouts: list[Workout]) -> list[ImprovementOut]:
    """First and latest best set of every exercise done at least twice, heaviest gains first."""
    history: dict[str, list[WorkoutExercise]] = {}
    for workout in workouts:
        for item in workout.exercises:
            if item.sets:
                history.setdefault(item.exercise.name, []).append(item)
    rows = []
    for items in history.values():
        if len(items) < 2:
            continue
        first, last = repo.best_set(items[0]), repo.best_set(items[-1])
        rows.append(
            ImprovementOut(
                exercise=exercise_name(items[0].exercise),
                unit=items[0].exercise.unit,
                first_amount=first.amount,
                first_weight_kg=first.weight_kg,
                last_amount=last.amount,
                last_weight_kg=last.weight_kg,
            )
        )
    rows.sort(
        key=lambda r: (
            (r.last_weight_kg or 0) - (r.first_weight_kg or 0),
            r.last_amount - r.first_amount,
        ),
        reverse=True,
    )
    return rows


def _highlights(done: int, volume: float, improvements: list[ImprovementOut]) -> list[str]:
    lines = []
    if done:
        lines.append(f"You completed {done} training session{'s' if done != 1 else ''}.")
    if volume:
        lines.append(f"You lifted {volume:,.0f} kg in total.")
    best = improvements[0] if improvements else None
    if best and (best.last_weight_kg or 0) > (best.first_weight_kg or 0):
        gain = best.last_weight_kg - (best.first_weight_kg or 0)
        lines.append(f"Your {best.exercise.lower()} went up by {gain:g} kg.")
    return lines


def build(db: Session, ctx: UserContext) -> FinalReportOut:
    challenge = current_challenge(db, ctx.user.id)
    if not challenge:
        raise NotFound("Start a challenge to get a report.")
    workouts = [w for w in repo.in_challenge(db, challenge.id) if w.scheduled_on <= ctx.today]
    done = [w for w in workouts if w.status == "completed"]
    end = challenge.weeks[-1].starts_on + timedelta(days=6)
    recovery = list(
        db.scalars(
            select(RecoveryLog).where(
                RecoveryLog.user_id == ctx.user.id,
                RecoveryLog.day.between(challenge.start_date, end),
            )
        )
    )
    phases = []
    for phase in PHASES:
        weeks = [w for w in challenge.weeks if w.phase == phase.number]
        first, last = weeks[0].starts_on, weeks[-1].starts_on + timedelta(days=6)
        mine = [w for w in workouts if w.week.phase == phase.number]
        phases.append(
            PhaseReportOut(
                number=phase.number,
                name=phase.name,
                planned=len(mine),
                completed=sum(w.status == "completed" for w in mine),
                avg_recovery=average(r.recovery for r in recovery if first <= r.day <= last),
            )
        )
    improvements = _improvements(done)
    volume = round(sum(repo.workout_volume(w) for w in done), 1)
    return FinalReportOut(
        is_final=challenge.status == "completed",
        weeks_done=sum(w.starts_on + timedelta(days=7) <= ctx.today for w in challenge.weeks),
        planned=len(workouts),
        completed=len(done),
        total_volume_kg=volume,
        total_minutes=sum(w.log.duration_minutes for w in done if w.log),
        phases=phases,
        improvements=improvements,
        meal_adherence=meals.adherence(db, ctx.user.id, challenge.start_date, min(end, ctx.today)),
        journal=[
            JournalOut(week_number=w.number, text=w.review.journal)
            for w in challenge.weeks
            if w.review and w.review.journal
        ],
        highlights=_highlights(len(done), volume, improvements),
    )
