"""How much work each exercise gets, by phase. Pure functions."""

import math
from dataclasses import dataclass, replace

from app.services.safety import SafetyPolicy

COMPOUND = {"squat", "hinge", "push_h", "push_v", "pull_h", "pull_v"}
SECONDS_TARGETS = {"mobility": (30, 45), "core": (20, 40), "abs": (20, 40)}
SET_CAP = {"beginner": 3, "intermediate": 4, "advanced": 5}
DELOAD_FACTOR = 0.6
WARM_UP_MINUTES = 8
SECONDS_PER_REP = 4
CHANGEOVER_SECONDS = 60  # walking over and setting up the next exercise
MOBILITY_SET_CAP = 4

# phase: (compound sets, compound reps, accessory sets, accessory reps)
PHASES = {
    1: (2, (10, 12), 2, (12, 15)),
    2: (3, (8, 12), 2, (12, 15)),
    3: (3, (8, 10), 3, (10, 12)),
    4: (4, (6, 10), 3, (10, 12)),
    5: (3, (8, 10), 2, (10, 12)),
}
MINIMUM_CARDIO_SECONDS = 300
USUAL_CARDIO_SECONDS = 40 * 60
# Which phase asks more of the body. Consolidation is lighter than progression.
DEMAND = {1: 1, 2: 2, 5: 3, 3: 4, 4: 5}


@dataclass(frozen=True)
class Target:
    sets: int
    minimum: int
    maximum: int
    rest_seconds: int


def lighter_phase(a: int, b: int) -> int:
    return min(a, b, key=DEMAND.__getitem__)


def prescribe(
    pattern: str,
    unit: str,
    rest_seconds: int,
    *,
    phase: int,
    experience: str,
    policy: SafetyPolicy,
    deload: bool = False,
    recover: bool = False,
) -> Target:
    compound_sets, compound_reps, accessory_sets, accessory_reps = PHASES[phase]
    if pattern in COMPOUND:
        sets, (low, high) = compound_sets, compound_reps
        sets += experience == "advanced"
    else:
        sets, (low, high) = accessory_sets, accessory_reps
    if pattern == "conditioning":
        # One block. balance() gives it the time the rest of the session leaves.
        return Target(1, MINIMUM_CARDIO_SECONDS, MINIMUM_CARDIO_SECONDS, rest_seconds)
    if pattern == "mobility":
        sets = 2
    if unit == "seconds":
        low, high = SECONDS_TARGETS.get(pattern, (20, 40))
    elif low < policy.minimum_reps:
        high += policy.minimum_reps - low
        low = policy.minimum_reps

    sets = min(sets, SET_CAP[experience], policy.maximum_sets)
    if deload:
        sets = math.ceil(sets * DELOAD_FACTOR)
    if recover:
        sets -= 1
    return Target(max(1, sets), low, high, rest_seconds)


def estimated_seconds(target: Target, unit: str) -> int:
    work = target.maximum * (SECONDS_PER_REP if unit == "reps" else 1)
    return CHANGEOVER_SECONDS + target.sets * (work + target.rest_seconds)


def cardio_reserve(session_minutes: int, *, endurance: bool) -> int:
    """Seconds of cardio every session keeps free, however demanding the lifting gets."""
    minutes = 15 if session_minutes >= 90 else 10 if session_minutes >= 60 else 5
    return (minutes + (session_minutes // 10 if endurance else 0)) * 60


@dataclass
class SessionItem:
    """One planned exercise while its session is being fitted to the chosen length."""

    pattern: str
    unit: str
    target: Target


def balance(items: list[SessionItem], session_minutes: int, maximum_cardio_seconds: int) -> None:
    """Fills the time the sets leave with easy cardio, then stretching, then more easy cardio.

    Lighter weeks have fewer sets, so they get more easy movement instead of a shorter session.
    """

    def missing() -> int:
        used = sum(estimated_seconds(i.target, i.unit) for i in items)
        return (session_minutes - WARM_UP_MINUTES) * 60 - used

    def fill_cardio(limit: int) -> None:
        for item in items:
            if item.pattern == "conditioning":
                wanted = math.ceil((item.target.maximum + missing()) / 60) * 60
                seconds = max(MINIMUM_CARDIO_SECONDS, min(limit, wanted))
                item.target = replace(item.target, minimum=seconds, maximum=seconds)

    fill_cardio(min(USUAL_CARDIO_SECONDS, maximum_cardio_seconds))
    stretches = [i for i in items if i.pattern == "mobility"]
    for _ in range(MOBILITY_SET_CAP):
        for item in stretches:
            if missing() > 0 and item.target.sets < MOBILITY_SET_CAP:
                item.target = replace(item.target, sets=item.target.sets + 1)
    if missing() > 0:
        fill_cardio(maximum_cardio_seconds)
