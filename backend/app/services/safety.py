"""What the user's age and health answers allow. Every feature asks here, never alone."""

from dataclasses import dataclass
from datetime import date

from app.models import UserProfile

MINIMUM_AGE = 14
ADULT_AGE = 18
OLDER_ADULT_AGE = 65
GYM_SESSION_MINUTES = 90


@dataclass(frozen=True)
class SafetyPolicy:
    is_minor: bool
    show_energy: bool
    allow_body_metrics: bool
    notices: tuple[str, ...]
    # Training limits.
    minimum_reps: int
    maximum_sets: int
    maximum_level: int
    minimum_session_minutes: int
    maximum_session_minutes: int
    maximum_cardio_seconds: int


def age_on(born: date, day: date) -> int:
    return day.year - born.year - ((day.month, day.day) < (born.month, born.day))


def policy_for(profile: UserProfile, today: date) -> SafetyPolicy:
    age = age_on(profile.date_of_birth, today)
    is_minor = age < ADULT_AGE
    older = age >= OLDER_ADULT_AGE
    cautious = is_minor or older or profile.needs_professional_review

    notices = []
    if is_minor:
        notices.append(
            "Train with a qualified coach or a guardian present, and share this plan with them."
        )
        notices.append("Growing bodies need plenty of food. This app never sets calorie limits.")
    if profile.needs_professional_review:
        notices.append(
            "You told us about a health condition, injury, pregnancy or medication. "
            "Ask your doctor or physiotherapist to look over this plan before you start."
        )
    elif older:
        notices.append("Ask your doctor to look over this plan before you start.")

    levels = {"beginner": 1, "intermediate": 2, "advanced": 3}
    level = levels[profile.experience]
    return SafetyPolicy(
        is_minor=is_minor,
        show_energy=not is_minor,
        allow_body_metrics=not is_minor,
        notices=tuple(notices),
        minimum_reps=8 if cautious else 6,
        maximum_sets=3 if cautious else 5,
        maximum_level=min(level, 1 if cautious else 3),
        # A trip to the gym is a full session, unless age or health is a reason to do less.
        minimum_session_minutes=30
        if cautious or profile.gym_access == "home"
        else GYM_SESSION_MINUTES,
        maximum_session_minutes=90 if cautious else 120,
        maximum_cardio_seconds=(25 if cautious else 60) * 60,
    )
