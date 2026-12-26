from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import Context, Db
from app.core.rate_limit import rate_limit
from app.schemas.nutrition import FoodOut, ProductOut, SearchText, UsdaFood
from app.services.nutrition import lookup

router = APIRouter(prefix="/nutrition", tags=["nutrition"])
external = [Depends(rate_limit("food-lookup", 20, 60))]
RequiredText = Annotated[SearchText, Query(min_length=2)]


@router.get("/foods")
def foods(ctx: Context, db: Db, q: SearchText = "") -> list[FoodOut]:
    return lookup.search(db, ctx, q)


@router.get("/usda", dependencies=external)
def search_usda(q: RequiredText, ctx: Context, db: Db) -> list[UsdaFood]:
    return lookup.search_usda(db, ctx, q)


@router.post("/usda/{external_id}", status_code=201, dependencies=external)
def save_usda(external_id: str, ctx: Context, db: Db) -> FoodOut:
    return lookup.save_usda(db, ctx, external_id)


@router.get("/products", dependencies=external)
def search_products(q: RequiredText, ctx: Context, db: Db) -> list[ProductOut]:
    return lookup.search_products(db, ctx, q)


@router.get("/products/{barcode}", dependencies=external)
def read_product(barcode: str, ctx: Context, db: Db) -> ProductOut:
    return lookup.read_product(db, ctx, barcode)


@router.post("/products/{barcode}", status_code=201, dependencies=external)
def save_product(barcode: str, ctx: Context, db: Db) -> FoodOut:
    return lookup.save_product(db, ctx, barcode)
