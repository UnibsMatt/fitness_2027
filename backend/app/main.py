import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api import (
    auth,
    challenges,
    exercises,
    meal_plans,
    notifications,
    nutrition,
    profile,
    progress,
    recipes,
    reviews,
    shopping,
    training,
    users,
    workouts,
)
from app.api.deps import Db, check_csrf
from app.core.config import get_settings
from app.core.errors import DomainError
from app.services.challenge.sync import sync_everyone

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
# httpx logs full request URLs at INFO.
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger("app")
SYNC_INTERVAL_SECONDS = 3600


async def _sync_forever() -> None:
    while True:
        try:
            await asyncio.to_thread(sync_everyone)
        except Exception:
            logger.exception("Background sync failed")
        await asyncio.sleep(SYNC_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    task = asyncio.create_task(_sync_forever()) if get_settings().background_sync else None
    yield
    if task:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


def create_app() -> FastAPI:
    settings = get_settings()
    docs = settings.environment != "production"
    app = FastAPI(
        title="Fiveplate",
        lifespan=lifespan,
        docs_url="/api/docs" if docs else None,
        openapi_url="/api/openapi.json" if docs else None,
        redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-CSRF-Token"],
    )

    api = APIRouter(prefix="/api", dependencies=[Depends(check_csrf)])
    for module in (
        auth, users, profile, challenges, training, exercises, workouts, nutrition, recipes,
        meal_plans, shopping, progress, reviews, notifications,
    ):  # fmt: skip
        api.include_router(module.router)

    @api.get("/health", tags=["health"])
    def health(db: Db) -> dict[str, str]:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}

    app.include_router(api)

    @app.exception_handler(DomainError)
    async def domain_error(_: Request, error: DomainError) -> JSONResponse:
        return JSONResponse({"detail": error.message}, status_code=error.status_code)

    return app


app = create_app()
