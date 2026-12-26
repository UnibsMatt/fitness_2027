import uuid
from datetime import date

from fastapi import APIRouter

from app.api.deps import Context, Db
from app.schemas.nutrition import CheckInput, ShoppingItemInput, ShoppingItemOut, ShoppingListOut
from app.services.nutrition import shopping

router = APIRouter(prefix="/shopping", tags=["shopping"])


@router.get("")
def read(week: date, ctx: Context, db: Db) -> ShoppingListOut | None:
    return shopping.read(db, ctx, week)


@router.post("/{list_id}/items", status_code=201)
def add_item(list_id: uuid.UUID, body: ShoppingItemInput, ctx: Context, db: Db) -> ShoppingItemOut:
    return shopping.add_item(db, ctx, list_id, body)


@router.patch("/items/{item_id}")
def check_item(item_id: uuid.UUID, body: CheckInput, ctx: Context, db: Db) -> ShoppingItemOut:
    return shopping.check_item(db, ctx, item_id, body.checked)


@router.delete("/items/{item_id}", status_code=204)
def delete_item(item_id: uuid.UUID, ctx: Context, db: Db) -> None:
    shopping.delete_item(db, ctx, item_id)
