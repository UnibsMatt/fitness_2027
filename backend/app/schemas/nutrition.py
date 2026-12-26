import uuid
from datetime import date
from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from app.schemas.common import Input, Schema, Translated

Slot = Literal["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"]
RecipeSlot = Literal["breakfast", "snack", "lunch", "dinner"]
Category = Literal["vegetables", "fruit", "protein", "dairy", "grains", "other"]
PrepStage = Literal["wash", "long_cook", "batch_cook", "assemble", "store"]
SearchText = Annotated[str, StringConstraints(max_length=60, strip_whitespace=True)]


class Nutrients(Schema):
    energy_kcal: float | None = None
    protein_g: float | None = None
    carbs_g: float | None = None
    fat_g: float | None = None
    fiber_g: float | None = None


class NutritionOut(Nutrients):
    basis: Literal["verified", "estimated", "partial", "unavailable"]


class FoodOut(Schema):
    id: uuid.UUID
    key: str
    name: str
    name_it: str
    category: Category
    allergens: list[str]
    allergens_verified: bool
    color: str
    unit_name: str | None
    unit_grams: float | None
    source: str
    source_ref: str
    per_100g: Nutrients
    blocked_by: list[str]


class IngredientOut(Schema):
    id: uuid.UUID
    food_id: uuid.UUID | None
    name: str
    grams: float | None
    measure: str
    unit_name: str | None
    unit_grams: float | None
    color: str
    category: Category
    allergens: list[str]


class ColorShare(Schema):
    color: str
    share: float


class RecipeSummary(Schema):
    id: uuid.UUID
    title: str
    title_it: str
    slots: list[RecipeSlot]
    total_minutes: int | None
    cost: int
    tags: list[str]
    image_url: str | None
    colors: list[ColorShare]
    source: str
    nutrition: NutritionOut
    favorite: bool
    blocked_by: list[str]


class Substitute(Schema):
    food_id: uuid.UUID
    name: str


class RecipeOut(RecipeSummary):
    prep_minutes: int | None
    cook_minutes: int | None
    steps: list[str]
    ingredients: list[IngredientOut]
    source_url: str | None
    make_ahead: str | None
    fridge_days: int | None
    freezable: bool
    fresh_note: str | None
    substitutes: dict[str, list[Substitute]]


class MealOut(Schema):
    id: uuid.UUID
    slot: Slot
    date: date
    completed: bool
    customized: bool
    recipe: RecipeSummary | None
    ingredients: list[IngredientOut]
    nutrition: NutritionOut


class MealDetail(MealOut):
    full_recipe: RecipeOut | None


class MealPlanDayOut(Schema):
    date: date
    is_training_day: bool
    meals: list[MealOut]
    nutrition: NutritionOut


class MealPlanOut(Schema):
    id: uuid.UUID
    week_start: date
    servings: int
    days: list[MealPlanDayOut]
    notes: list[Translated]


class MealPlanInput(Input):
    week: date
    regenerate: bool = False


class MealInput(Input):
    completed: bool


class MealRecipeInput(Input):
    recipe_id: uuid.UUID | None


class MealIngredientInput(Input):
    food_id: uuid.UUID | None = None
    grams: float | None = Field(default=None, gt=0, le=2000)


class ShoppingItemOut(Schema):
    id: uuid.UUID
    name: str
    category: Category
    grams: float | None
    unit_name: str | None
    unit_grams: float | None
    note: str
    checked: bool
    is_manual: bool
    in_pantry: bool


class ShoppingListOut(Schema):
    id: uuid.UUID
    week_start: date
    items: list[ShoppingItemOut]


class ShoppingItemInput(Input):
    name: str = Field(min_length=1, max_length=200)
    category: Category = "other"
    note: str = Field(default="", max_length=200)


class CheckInput(Input):
    checked: bool


class PrepTaskOut(Schema):
    id: uuid.UUID
    stage: PrepStage
    title: str
    detail: str
    storage: str
    start_minute: int
    minutes: int
    checked: bool


class FreshFood(Schema):
    food: str
    days: list[date]


class DailyMeal(Schema):
    slot: Slot
    title: Translated
    status: Literal["ready", "finish", "fresh"]
    note: str


class DailyPrep(Schema):
    date: date
    meals: list[DailyMeal]


class PrepPlanOut(Schema):
    week_start: date
    prep_day: date
    total_minutes: int
    tasks: list[PrepTaskOut]
    fresh: list[FreshFood]
    storage_tips: list[Translated]
    daily: list[DailyPrep]


class DiscoveredRecipe(Schema):
    external_id: str
    title: str
    image_url: str | None
    saved_recipe_id: uuid.UUID | None


class UsdaFood(Schema):
    external_id: str
    name: str
    per_100g: Nutrients


class ProductOut(Schema):
    barcode: str
    name: str
    brand: str
    image_url: str | None
    ingredients_text: str
    allergens: list[str]
    allergens_verified: bool
    per_100g: Nutrients
    blocked_by: list[str]


class PrintInput(Input):
    week: date
    weeks: int = Field(default=1, ge=1, le=4)


class RecipesPrintWeek(Schema):
    plan: MealPlanOut
    recipes: list[RecipeOut]  # every recipe in the plan once
