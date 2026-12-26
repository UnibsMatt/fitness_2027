"""Chooses exercises the user can do with their equipment and experience. Pure functions."""

from collections.abc import Iterable

from app.models import Exercise, UserProfile
from app.services.safety import SafetyPolicy

# Phases 3 and 4 use a variation; phase 5 returns to the first choices so progress is comparable.
ROTATION = {1: 0, 2: 0, 3: 1, 4: 1, 5: 0}
KIND_ORDER = ("machine", "dumbbell", "barbell", "band", "bodyweight")
ALL_EQUIPMENT = frozenset(
    {"dumbbells", "barbell", "rack", "bench", "kettlebell", "machines", "cables", "bands",
     "pullup_bar"}
)  # fmt: skip


def owned_equipment(profile: UserProfile) -> frozenset[str]:
    if not profile.equipment and profile.gym_access != "home":
        return ALL_EQUIPMENT
    return frozenset(profile.equipment)


def is_available(exercise: Exercise, equipment: frozenset[str], policy: SafetyPolicy) -> bool:
    return exercise.level <= policy.maximum_level and all(
        any(option in equipment for option in need.split("/")) for need in exercise.equipment
    )


def candidates(
    library: Iterable[Exercise], pattern: str, equipment: frozenset[str], policy: SafetyPolicy
) -> list[Exercise]:
    usable = [e for e in library if e.pattern == pattern and is_available(e, equipment, policy)]
    return sorted(
        usable,
        key=lambda e: (
            e.load_kind == "bodyweight", -e.level, not e.equipment, KIND_ORDER.index(e.load_kind),
            e.key,
        ),
    )  # fmt: skip


def choose(
    options: list[Exercise], *, occurrence: int, phase: int, used: set[str]
) -> Exercise | None:
    """`occurrence` counts earlier uses of the pattern this week, so repeated patterns vary."""
    fresh = [e for e in options if e.key not in used]
    if not fresh:
        return None
    pool = fresh[:3]
    return pool[(occurrence + ROTATION[phase]) % len(pool)]
