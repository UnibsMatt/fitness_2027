from fastapi import APIRouter

from app.api.deps import Context, CurrentUser, Db
from app.schemas.user import ExclusionsIO, ProfileInput, ProfileOut, ReminderKind
from app.services import profile

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("")
def read(ctx: Context, db: Db) -> ProfileOut:
    return profile.read_profile(db, ctx)


@router.put("")
def save(body: ProfileInput, user: CurrentUser, db: Db) -> ProfileOut:
    return profile.save_profile(db, user, body)


@router.patch("/reminders")
def reminders(body: dict[ReminderKind, bool], ctx: Context, db: Db) -> ProfileOut:
    return profile.save_reminders(db, ctx, body)


@router.get("/exclusions")
def read_exclusions(ctx: Context, db: Db) -> ExclusionsIO:
    return profile.read_exclusions(db, ctx.user)


@router.put("/exclusions")
def save_exclusions(body: ExclusionsIO, ctx: Context, db: Db) -> ExclusionsIO:
    return profile.save_exclusions(db, ctx, body)
