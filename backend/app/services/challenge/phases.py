from dataclasses import dataclass

TOTAL_WEEKS = 20
WEEKS_PER_PHASE = 4


@dataclass(frozen=True)
class Phase:
    number: int
    name: str
    summary: str
    goals: tuple[str, ...]


PHASES = (
    Phase(1, "Foundation", "Learn the movements and make training a habit.",
          ("Show up for your sessions", "Learn good technique", "Cook from your plan",
           "Log a starting point")),
    Phase(2, "Consistency", "Same movements, a little more work.",
          ("Build strength step by step", "Refine your technique", "Settle into a routine")),
    Phase(3, "Development", "New variations of the lifts you know.",
          ("Try new exercise variations", "Track what improves", "Check your recovery")),
    Phase(4, "Progression", "Your fullest training weeks, if recovery allows.",
          ("Adjust volume to how you feel", "Review each lift", "Adapt your schedule")),
    Phase(5, "Consolidation", "Back to your first exercises, to see how far you've come.",
          ("Compare with month one", "Keep the habits that work", "Read your final report")),
)  # fmt: skip


def phase_of(week_number: int) -> int:
    return (week_number - 1) // WEEKS_PER_PHASE + 1


def is_deload(week_number: int) -> bool:
    """Every fourth week is a recovery week."""
    return week_number % WEEKS_PER_PHASE == 0
