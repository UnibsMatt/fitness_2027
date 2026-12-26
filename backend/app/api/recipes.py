import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import Context, Db
from app.core.rate_limit import rate_limit
from app.schemas.nutrition import (
    DiscoveredRecipe,
    RecipeOut,
    RecipeSlot,
    RecipeSummary,
    SearchText,
)
from app.services.recipes import catalogue, discovery

router = APIRouter(prefix="/recipes", tags=["recipes"])
external = [Depends(rate_limit("recipe-discovery", 20, 60))]


@router.get("")
def search(
    ctx: Context,
    db: Db,
    q: SearchText = "",
    slot: RecipeSlot | None = None,
    favorites: bool = False,
    max_minutes: Annotated[int | None, Query(ge=1, le=600)] = None,
    include_blocked: bool = False,
) -> list[RecipeSummary]:
    return catalogue.search(db, ctx, q, slot, favorites, max_minutes, include_blocked)


@router.get("/discover", dependencies=external)
def discover(
    ctx: Context, db: Db, response: Response, q: SearchText = "", area: SearchText = ""
) -> list[DiscoveredRecipe]:
    found, live = discovery.discover(db, q, area)
    response.headers["X-Recipe-Source"] = "themealdb" if live else "catalogue"
    return found


@router.post("/discover/{external_id}", status_code=201, dependencies=external)
def save_discovered(external_id: str, ctx: Context, db: Db) -> RecipeOut:
    return catalogue.save_discovered(db, ctx, external_id)


@router.get("/{recipe_id}")
def read(recipe_id: uuid.UUID, ctx: Context, db: Db) -> RecipeOut:
    return catalogue.read(db, ctx, recipe_id)


@router.put("/{recipe_id}/favorite", status_code=204)
def add_favorite(recipe_id: uuid.UUID, ctx: Context, db: Db) -> None:
    catalogue.set_favorite(db, ctx, recipe_id, True)


@router.delete("/{recipe_id}/favorite", status_code=204)
def remove_favorite(recipe_id: uuid.UUID, ctx: Context, db: Db) -> None:
    catalogue.set_favorite(db, ctx, recipe_id, False)
