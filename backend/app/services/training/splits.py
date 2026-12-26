"""Weekly split templates. Patterns are listed by importance; short sessions keep the first ones."""

from dataclasses import dataclass


@dataclass(frozen=True)
class DayTemplate:
    title: str
    patterns: tuple[str, ...]


# Every session has these, whatever its length: they are added before the other patterns.
ALWAYS = ("abs", "conditioning")


def fixed_patterns(session_minutes: int) -> tuple[str, ...]:
    return (*ALWAYS, "mobility") if session_minutes >= 60 else ALWAYS


UPPER_A = DayTemplate(
    "Upper body and core",
    (
        "push_h", "pull_h", "push_v", "pull_v", "mobility", "arms", "shoulders_iso", "core",
        "push_h", "mobility", "arms", "pull_h",
    ),
)  # fmt: skip
LOWER_A = DayTemplate(
    "Lower body and mobility",
    (
        "squat", "hinge", "lunge", "mobility", "knee_flexion", "calves", "core", "mobility",
        "squat", "hinge", "lunge", "mobility",
    ),
)  # fmt: skip
FULL = DayTemplate(
    "Full body and core",
    (
        "hinge", "push_h", "pull_h", "lunge", "mobility", "core", "shoulders_iso", "calves",
        "mobility", "arms", "squat", "pull_v",
    ),
)  # fmt: skip
UPPER_B = DayTemplate(
    "Upper body, pull focus",
    (
        "pull_v", "push_v", "pull_h", "push_h", "mobility", "arms", "shoulders_iso", "core",
        "pull_v", "mobility", "arms", "push_v",
    ),
)  # fmt: skip
LOWER_B = DayTemplate(
    "Lower body, hinge focus",
    (
        "hinge", "lunge", "squat", "mobility", "knee_flexion", "calves", "core", "mobility",
        "hinge", "lunge", "squat", "mobility",
    ),
)  # fmt: skip
ACTIVE = DayTemplate(
    "Easy conditioning and mobility",
    (
        "mobility", "core", "mobility", "abs", "mobility", "core", "shoulders_iso", "calves",
        "mobility", "arms", "core",
    ),
)  # fmt: skip

SPLITS: dict[int, tuple[str, tuple[DayTemplate, ...]]] = {
    3: ("Upper, lower and full body", (UPPER_A, LOWER_A, FULL)),
    4: ("Upper and lower, twice", (UPPER_A, LOWER_A, UPPER_B, LOWER_B)),
    5: ("Upper and lower with an easy day", (UPPER_A, LOWER_A, ACTIVE, UPPER_B, LOWER_B)),
}

GOAL_PATTERNS = {"mobility": "mobility", "build_muscle": "arms"}
# The order exercises are done in: demanding lifts first, stretches last.
SESSION_ORDER = (
    "squat", "hinge", "push_h", "pull_h", "push_v", "pull_v", "lunge", "knee_flexion", "calves",
    "shoulders_iso", "arms", "abs", "core", "conditioning", "mobility",
)  # fmt: skip


def prioritised_patterns(template: DayTemplate, goals: list[str]) -> list[str]:
    """Moves the patterns that serve the user's goals up to just after the main lifts."""
    patterns = list(template.patterns)
    for goal in goals:
        wanted = GOAL_PATTERNS.get(goal)
        if wanted and wanted not in patterns[:4]:
            if wanted in patterns:
                patterns.remove(wanted)
            patterns.insert(min(3, len(patterns)), wanted)
    return patterns
