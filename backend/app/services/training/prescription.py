"""How much work each exercise gets, by phase. Pure functions."""

import math
from dataclasses import dataclass

from app.services.safety import SafetyPolicy

COMPOUND = {"squat", "hinge", "push_h", "push_v", "pull_h", "pull_v"}
SECONDS_TARGETS = {"conditioning": (300, 480), "mobility": (30, 45), "core": (20, 40)}
SET_CAP = {"beginner": 3, "intermediate": 4, "advanced": 5}
DELOAD_FACTOR = 0.6
WARM_UP_MINUTES = 6
SECONDS_PER_REP = 4

# phase: (compound sets, compound reps, accessory sets, accessory reps)
PHASES = {
    1: (2, (10, 12), 2, (12, 15)),
    2: (3, (8, 12), 2, (12, 15)),
    3: (3, (8, 10), 3, (10, 12)),
    4: (4, (6, 10), 3, (10, 12)),
    5: (3, (8, 10), 2, (10, 12)),
}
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
    if pattern in ("mobility", "conditioning"):
        sets = 1 if pattern == "conditioning" else 2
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
    return target.sets * (work + target.rest_seconds)
