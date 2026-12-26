"""Decides whether next week eases off, stays level or moves on. Pure functions.

Any sign of poor recovery wins over good performance, and without evidence of recovery the
plan never gets harder.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class WeekEvidence:
    planned: int
    completed: int
    set_completion: float | None
    effort: float | None
    energy: float | None
    recovery: float | None
    sleep_hours: float | None
    difficulty: int | None
    pain_reported: bool


@dataclass(frozen=True)
class Outcome:
    decision: str  # recover, hold, progress
    reasons: list[str]


def decide(week: WeekEvidence) -> Outcome:
    recover = []
    if week.pain_reported:
        recover.append("You reported pain. Swap what hurts, and see a professional if it stays.")
    if week.recovery is not None and week.recovery <= 2:
        recover.append("Your recovery was low.")
    if week.energy is not None and week.energy <= 2:
        recover.append("Your energy was low.")
    if week.sleep_hours is not None and week.sleep_hours < 6:
        recover.append(f"You slept {week.sleep_hours:.1f} hours a night on average.")
    if week.effort is not None and week.effort >= 4.5:
        recover.append("Your sessions felt close to maximal.")
    if recover:
        return Outcome("recover", recover)

    hold = []
    if week.planned == 0:
        hold.append("No sessions were planned.")
    elif week.completed / week.planned < 0.75:
        hold.append(
            f"You did {week.completed} of {week.planned} sessions, so the plan waits for you."
        )
    if week.set_completion is not None and week.set_completion < 0.85:
        hold.append("Some sets were left out. The same targets again will help.")
    if (week.difficulty or 0) >= 4 or (week.effort or 0) >= 4:
        hold.append("The week felt hard enough already.")
    if week.recovery is None:
        hold.append("There's no recovery information yet, so the plan stays level.")
    if hold:
        return Outcome("hold", hold)
    return Outcome("progress", ["You trained consistently and recovered well."])
