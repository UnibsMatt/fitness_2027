from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import UserContext
from app.core.errors import DomainError, Forbidden
from app.models import ProgressLog, RecoveryLog
from app.schemas.tracking import DailyLogInput, DailyLogOut

BODY_FIELDS = {"weight_kg", "waist_cm"}
PROGRESS_FIELDS = {"water_ml", "notes"} | BODY_FIELDS
RECOVERY_FIELDS = {"sleep_hours", "energy", "recovery", "soreness"}


def _get(db: Session, model: type, ctx: UserContext, day: date):
    return db.scalar(select(model).where(model.user_id == ctx.user.id, model.day == day))


def read_log(db: Session, ctx: UserContext, day: date) -> DailyLogOut:
    progress = _get(db, ProgressLog, ctx, day)
    recovery = _get(db, RecoveryLog, ctx, day)
    visible = PROGRESS_FIELDS if ctx.policy.allow_body_metrics else PROGRESS_FIELDS - BODY_FIELDS
    values = {name: getattr(progress, name) for name in visible} if progress else {}
    if recovery:
        values |= {name: getattr(recovery, name) for name in RECOVERY_FIELDS}
    return DailyLogOut(date=day, **values)


def save_log(db: Session, ctx: UserContext, day: date, data: DailyLogInput) -> DailyLogOut:
    if day > ctx.today:
        raise DomainError("You can't log a day that hasn't happened yet.")
    changes = data.model_dump(include=data.model_fields_set)
    if not ctx.policy.allow_body_metrics and any(changes.get(f) is not None for f in BODY_FIELDS):
        raise Forbidden("Body measurements are only available to adults.")
    for model, fields in ((ProgressLog, PROGRESS_FIELDS), (RecoveryLog, RECOVERY_FIELDS)):
        values = {k: v for k, v in changes.items() if k in fields}
        if not values:
            continue
        row = _get(db, model, ctx, day)
        if row is None:
            row = model(user_id=ctx.user.id, day=day)
            db.add(row)
        for name, value in values.items():
            setattr(row, name, value)
    db.commit()
    return read_log(db, ctx, day)
