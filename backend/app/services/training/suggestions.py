"""Load advice. A number is only ever derived from sets the user logged. Pure functions."""

import math
from collections.abc import Sequence
from dataclasses import dataclass

from app.models import WorkoutSet

INCREMENT_KG = {"barbell": 2.5, "machine": 2.5, "dumbbell": 1.0}
LIGHTER = 0.9


@dataclass(frozen=True)
class Suggestion:
    weight_kg: float | None
    text: str


def _round_down(weight: float) -> float:
    return math.floor(weight * 2) / 2


def _without_history(load_kind: str, unit: str) -> Suggestion:
    if unit == "seconds":
        return Suggestion(None, "Stop while your form is still good. Shorter is fine.")
    if load_kind == "bodyweight":
        return Suggestion(None, "Stop with 2 or 3 good reps left.")
    if load_kind == "band":
        return Suggestion(None, "Pick a band you could move 4 more times.")
    return Suggestion(None, "Pick a load you could lift 4 more times.")


def suggest(
    *,
    load_kind: str,
    unit: str,
    target_min: int,
    target_max: int,
    previous: Sequence[WorkoutSet],
    previous_target_sets: int,
    decision: str | None,
    is_deload: bool,
    is_minor: bool,
    had_pain: bool,
) -> Suggestion:
    weights = [s.weight_kg for s in previous if s.weight_kg]
    if not weights:
        return _without_history(load_kind, unit)

    weight = max(weights)
    if had_pain:
        return Suggestion(
            _round_down(weight * LIGHTER),
            "You reported pain last time. Go lighter, or swap this exercise. Stop if it hurts.",
        )
    if is_deload:
        return Suggestion(_round_down(weight * LIGHTER), "Recovery week: keep it light and smooth.")
    if decision == "recover":
        return Suggestion(_round_down(weight * LIGHTER), "Go a little lighter while you recover.")
    if min(s.amount for s in previous) < target_min:
        return Suggestion(
            _round_down(weight * 0.95), f"A touch lighter, so every set reaches {target_min}."
        )

    earned = len(previous) >= previous_target_sets and all(
        s.amount >= target_max and s.weight_kg == weight for s in previous
    )
    step = INCREMENT_KG.get(load_kind)
    if earned and decision == "progress" and step:
        if is_minor:
            return Suggestion(weight, "Great control. Ask your coach before adding weight.")
        return Suggestion(weight + step, f"You reached {target_max} in every set. Add {step:g} kg.")
    return Suggestion(weight, f"Same load as last time. Aim for {target_max} good reps.")
