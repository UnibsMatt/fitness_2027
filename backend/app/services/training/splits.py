"""Weekly split templates. Patterns are listed by importance; short sessions keep the first ones."""

from dataclasses import dataclass


@dataclass(frozen=True)
class DayTemplate:
    title: str
    patterns: tuple[str, ...]


UPPER_A = DayTemplate(
    "Upper body and core",
    ("push_h", "pull_h", "push_v", "pull_v", "core", "shoulders_iso", "arms", "mobility"),
)
LOWER_A = DayTemplate(
    "Lower body and mobility",
    ("squat", "hinge", "lunge", "mobility", "core", "knee_flexion", "calves", "conditioning"),
)
FULL = DayTemplate(
    "Full body and core",
    ("hinge", "push_h", "pull_h", "lunge", "core", "mobility", "conditioning", "calves"),
)
UPPER_B = DayTemplate(
    "Upper body, pull focus",
    ("pull_v", "push_v", "pull_h", "push_h", "core", "arms", "shoulders_iso", "mobility"),
)
LOWER_B = DayTemplate(
    "Lower body, hinge focus",
    ("hinge", "lunge", "squat", "mobility", "knee_flexion", "calves", "core", "conditioning"),
)
ACTIVE = DayTemplate(
    "Easy conditioning and mobility",
    ("conditioning", "core", "mobility", "mobility", "core", "shoulders_iso"),
)

SPLITS: dict[int, tuple[str, tuple[DayTemplate, ...]]] = {
    3: ("Upper, lower and full body", (UPPER_A, LOWER_A, FULL)),
    4: ("Upper and lower, twice", (UPPER_A, LOWER_A, UPPER_B, LOWER_B)),
    5: ("Upper and lower with an easy day", (UPPER_A, LOWER_A, ACTIVE, UPPER_B, LOWER_B)),
}

GOAL_PATTERNS = {"mobility": "mobility", "endurance": "conditioning", "build_muscle": "arms"}
# The order exercises are done in: demanding lifts first, stretches last.
SESSION_ORDER = (
    "squat", "hinge", "push_h", "pull_h", "push_v", "pull_v", "lunge", "knee_flexion", "calves",
    "shoulders_iso", "arms", "core", "conditioning", "mobility",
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
