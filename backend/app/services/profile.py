from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.api.deps import UserContext, user_context
from app.core.clock import today_in
from app.core.errors import DomainError
from app.models import FitnessGoal, FoodAllergy, FoodExclusion, User, UserProfile
from app.schemas.user import AllergyItem, ExclusionsIO, PolicyOut, ProfileInput, ProfileOut
from app.services.challenge import plans
from app.services.nutrition import planner
from app.services.safety import ADULT_AGE, MINIMUM_AGE, age_on

REMINDERS = ("workout", "meal_plan", "sunday_prep", "log_workout", "weekly_review")
TRAINING_FIELDS = (
    "experience", "gym_access", "equipment", "days_per_week", "training_weekdays",
    "session_minutes", "needs_professional_review", "date_of_birth",
)  # fmt: skip


def read_exclusions(db: Session, user: User) -> ExclusionsIO:
    terms = db.scalars(
        select(FoodExclusion.term)
        .where(FoodExclusion.user_id == user.id)
        .order_by(FoodExclusion.term)
    )
    allergies = db.scalars(
        select(FoodAllergy).where(FoodAllergy.user_id == user.id).order_by(FoodAllergy.allergen)
    )
    return ExclusionsIO(
        exclusions=list(terms),
        allergies=[AllergyItem(allergen=a.allergen, kind=a.kind) for a in allergies],
    )


def _replace_exclusions(db: Session, user: User, data: ExclusionsIO) -> None:
    for model in (FoodExclusion, FoodAllergy):
        db.execute(delete(model).where(model.user_id == user.id))
    db.add_all(FoodExclusion(user_id=user.id, term=term) for term in data.exclusions)
    db.add_all(
        FoodAllergy(user_id=user.id, allergen=item.allergen, kind=item.kind)
        for item in data.allergies
    )


def save_exclusions(db: Session, ctx: UserContext, data: ExclusionsIO) -> ExclusionsIO:
    _replace_exclusions(db, ctx.user, data)
    db.flush()
    # Commits the new rules and the replaced meals together, so unsafe meals can never remain.
    planner.reconcile_exclusions(db, ctx)
    return read_exclusions(db, ctx.user)


def _check_age(data: ProfileInput) -> None:
    age = age_on(data.date_of_birth, today_in(data.timezone))
    if age > 110:
        raise DomainError("Check your date of birth.")
    if age < MINIMUM_AGE:
        raise DomainError(f"Fiveplate is for people aged {MINIMUM_AGE} and over.")
    if age < ADULT_AGE:
        if not data.guardian_confirmed:
            raise DomainError("A parent or guardian needs to agree before you start.")
        data.weight_kg = None


def _check_session_length(ctx: UserContext) -> None:
    minutes, policy = ctx.profile.session_minutes, ctx.policy
    if minutes < policy.minimum_session_minutes:
        raise DomainError(f"Gym sessions last at least {policy.minimum_session_minutes} minutes.")
    if minutes > policy.maximum_session_minutes:
        raise DomainError(
            f"Choose a session of at most {policy.maximum_session_minutes} minutes for now."
        )


def save_profile(db: Session, user: User, data: ProfileInput) -> ProfileOut:
    _check_age(data)
    profile = user.profile
    is_new = profile is None
    if is_new:
        profile = UserProfile(user_id=user.id, reminders=dict.fromkeys(REMINDERS, True))
        db.add(profile)
    before = None if is_new else {name: getattr(profile, name) for name in TRAINING_FIELDS}
    values = data.model_dump(exclude={"goals", "exclusions", "allergies"})
    for name, value in values.items():
        setattr(profile, name, value)
    db.execute(delete(FitnessGoal).where(FitnessGoal.user_id == user.id))
    db.add_all(FitnessGoal(user_id=user.id, kind=goal) for goal in data.goals)
    _replace_exclusions(db, user, data)
    db.flush()
    db.expire(user)

    ctx = user_context(user)
    _check_session_length(ctx)
    if is_new:
        db.commit()
    else:
        # Commits the new rules and the replaced meals together, so unsafe meals can never remain.
        planner.reconcile_exclusions(db, ctx)
    if before and before != {name: getattr(profile, name) for name in TRAINING_FIELDS}:
        plans.rebuild_upcoming(db, ctx)
    return read_profile(db, ctx)


def read_profile(db: Session, ctx: UserContext) -> ProfileOut:
    profile = ctx.profile
    goals = db.scalars(select(FitnessGoal.kind).where(FitnessGoal.user_id == ctx.user.id))
    exclusions = read_exclusions(db, ctx.user)
    columns = {c.key: getattr(profile, c.key) for c in UserProfile.__table__.columns}
    values = {name: columns[name] for name in ProfileOut.model_fields if name in columns}
    return ProfileOut(
        **values,
        goals=list(goals),
        exclusions=exclusions.exclusions,
        allergies=exclusions.allergies,
        age=age_on(profile.date_of_birth, ctx.today),
        policy=PolicyOut.model_validate(ctx.policy),
    )


def save_reminders(db: Session, ctx: UserContext, changes: dict[str, bool]) -> ProfileOut:
    ctx.profile.reminders = {**ctx.profile.reminders, **changes}
    db.commit()
    return read_profile(db, ctx)
