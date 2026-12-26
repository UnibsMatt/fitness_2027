from fastapi import APIRouter

from app.api.deps import Context, Db
from app.schemas.training import ChallengeOut, FinalReportOut, StartChallengeInput
from app.services.challenge import plans, sync
from app.services.challenge.presenter import challenge_out
from app.services.progress import report

router = APIRouter(prefix="/challenges", tags=["challenges"])


@router.get("/current")
def current(ctx: Context, db: Db) -> ChallengeOut | None:
    sync.sync_user(db, ctx)
    challenge = plans.current_challenge(db, ctx.user.id)
    return challenge_out(ctx, challenge) if challenge else None


@router.post("", status_code=201)
def start(body: StartChallengeInput, ctx: Context, db: Db) -> ChallengeOut:
    challenge = plans.start_challenge(db, ctx, body.start)
    sync.sync_user(db, ctx)
    return challenge_out(ctx, challenge)


@router.post("/current/stop")
def stop(ctx: Context, db: Db) -> ChallengeOut:
    return challenge_out(ctx, plans.stop_challenge(db, ctx))


@router.get("/current/report")
def final_report(ctx: Context, db: Db) -> FinalReportOut:
    return report.build(db, ctx)
