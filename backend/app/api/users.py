from fastapi import APIRouter, Depends, Response

from app.api.auth import clear_session, user_out
from app.api.deps import CurrentUser, Db
from app.core.rate_limit import rate_limit
from app.schemas.user import DeleteAccountInput, LocaleInput, PasswordChangeInput, UserOut
from app.services import auth

router = APIRouter(prefix="/users", tags=["users"])
password_limit = Depends(rate_limit("password", 10, 900))


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.put("/me/locale")
def save_locale(body: LocaleInput, user: CurrentUser, db: Db) -> UserOut:
    user.locale = body.locale
    db.commit()
    return user_out(user)


@router.post("/me/password", status_code=204, dependencies=[password_limit])
def change_password(
    body: PasswordChangeInput, user: CurrentUser, db: Db, response: Response
) -> None:
    auth.change_password(db, user, body.current_password, body.new_password)
    clear_session(response)


@router.delete("/me", status_code=204, dependencies=[password_limit])
def delete_account(body: DeleteAccountInput, user: CurrentUser, db: Db, response: Response) -> None:
    auth.delete_account(db, user, body.password)
    clear_session(response)
