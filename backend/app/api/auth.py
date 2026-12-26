import secrets

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response

from app.api.deps import ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE, Db
from app.core.config import get_settings
from app.core.i18n import current_locale, tr, use_locale
from app.core.rate_limit import rate_limit
from app.models import User
from app.schemas.user import (
    LoginInput,
    RegisterInput,
    ResetConfirmInput,
    ResetRequestInput,
    UserOut,
)
from app.services import auth
from app.services.email import send_email

router = APIRouter(prefix="/auth", tags=["auth"])
REFRESH_PATH = "/api/auth"


def user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id, email=user.email, onboarded=user.profile is not None, locale=user.locale
    )


def _set_cookie(response: Response, name: str, value: str, *, path: str = "/", http_only=True):
    settings = get_settings()
    response.set_cookie(
        name,
        value,
        max_age=settings.refresh_token_days * 86400,
        path=path,
        httponly=http_only,
        secure=settings.cookie_secure,
        samesite="lax",
    )


def _set_session(response: Response, tokens: auth.IssuedTokens) -> None:
    _set_cookie(response, ACCESS_COOKIE, tokens.access)
    _set_cookie(response, REFRESH_COOKIE, tokens.refresh, path=REFRESH_PATH)


def clear_session(response: Response) -> None:
    response.delete_cookie(ACCESS_COOKIE)
    response.delete_cookie(REFRESH_COOKIE, path=REFRESH_PATH)


@router.get("/csrf", status_code=204)
def csrf(request: Request, response: Response) -> None:
    if not request.cookies.get(CSRF_COOKIE):
        _set_cookie(response, CSRF_COOKIE, secrets.token_urlsafe(32), http_only=False)


@router.post("/register", status_code=201, dependencies=[Depends(rate_limit("register", 10, 3600))])
def register(body: RegisterInput, db: Db, response: Response) -> UserOut:
    user = auth.register(db, body.email, body.password)
    _set_session(response, auth.open_session(db, user.id))
    return user_out(user)


@router.post("/login", dependencies=[Depends(rate_limit("login", 10, 300))])
def login(body: LoginInput, db: Db, response: Response) -> UserOut:
    user = auth.authenticate(db, body.email, body.password)
    _set_session(response, auth.open_session(db, user.id))
    _set_cookie(response, CSRF_COOKIE, secrets.token_urlsafe(32), http_only=False)
    return user_out(user)


@router.post("/refresh", status_code=204)
def refresh(request: Request, db: Db, response: Response) -> None:
    _set_session(response, auth.renew_session(db, request.cookies.get(REFRESH_COOKIE, "")))


@router.post("/logout", status_code=204)
def logout(request: Request, db: Db, response: Response) -> None:
    auth.close_session(db, request.cookies.get(REFRESH_COOKIE, ""))
    clear_session(response)


@router.post(
    "/password-reset", status_code=202, dependencies=[Depends(rate_limit("reset", 5, 3600))]
)
def request_reset(body: ResetRequestInput, db: Db, tasks: BackgroundTasks) -> dict[str, str]:
    if link := auth.create_reset_link(db, body.email):
        with use_locale(auth.find_user(db, body.email).locale or current_locale()):
            subject = tr("Reset your Fiveplate password")
            message = tr(
                f"Open this link within {auth.RESET_MINUTES} minutes to choose a new password:\n\n"
                f"{link}\n\nIf you didn't ask for this, you can ignore this email."
            )
        tasks.add_task(send_email, body.email, subject, message)
    return {"detail": tr("If that address has an account, a reset link is on its way.")}


@router.post(
    "/password-reset/confirm",
    status_code=204,
    dependencies=[Depends(rate_limit("reset-confirm", 10, 3600))],
)
def confirm_reset(body: ResetConfirmInput, db: Db) -> None:
    auth.reset_password(db, body.token, body.password)
