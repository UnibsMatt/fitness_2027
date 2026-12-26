import uuid
from datetime import date
from typing import Any

from sqlalchemy import (
    ARRAY,
    Boolean,
    CheckConstraint,
    ForeignKey,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, IdMixin, TimestampMixin
from app.models.user import user_fk


class Food(IdMixin, TimestampMixin, Base):
    __tablename__ = "foods"

    key: Mapped[str] = mapped_column(String(80), unique=True)
    # Set for foods a user imported from an external source; null for the shared catalogue.
    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(200))
    name_it: Mapped[str] = mapped_column(String(200), default="")
    category: Mapped[str] = mapped_column(String(20))
    allergens: Mapped[list[str]] = mapped_column(ARRAY(String(30)), default=list)
    allergens_verified: Mapped[bool] = mapped_column(default=True)
    tags: Mapped[list[str]] = mapped_column(ARRAY(String(40)), default=list)
    contains: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    aliases: Mapped[list[str]] = mapped_column(ARRAY(String(80)), default=list)
    sub_group: Mapped[str] = mapped_column(String(30), default="", index=True)
    color: Mapped[str] = mapped_column(String(9), default="#9a9a90")
    unit_name: Mapped[str | None] = mapped_column(String(30))
    unit_grams: Mapped[float | None]
    nutrients: Mapped[dict[str, float | None]] = mapped_column(JSONB, default=dict)  # per 100 g
    source: Mapped[str] = mapped_column(String(20), default="usda")
    source_ref: Mapped[str] = mapped_column(String(60), default="")


class Recipe(IdMixin, TimestampMixin, Base):
    __tablename__ = "recipes"

    key: Mapped[str] = mapped_column(String(80), unique=True)
    title: Mapped[str] = mapped_column(String(200))
    title_it: Mapped[str] = mapped_column(String(200), default="")
    slots: Mapped[list[str]] = mapped_column(ARRAY(String(20)))
    prep_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    cook_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    cost: Mapped[int] = mapped_column(SmallInteger, default=2)
    tags: Mapped[list[str]] = mapped_column(ARRAY(String(30)), default=list)
    steps: Mapped[list[str]] = mapped_column(JSONB)
    image_url: Mapped[str | None] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(20), default="fiveplate")
    source_url: Mapped[str | None] = mapped_column(Text)
    # False when an ingredient could not be identified, so exclusions cannot be guaranteed.
    fully_mapped: Mapped[bool] = mapped_column(default=True)
    make_ahead: Mapped[str | None] = mapped_column(Text)
    make_ahead_minutes: Mapped[int | None] = mapped_column(SmallInteger)
    fridge_days: Mapped[int | None] = mapped_column(SmallInteger)
    freezable: Mapped[bool] = mapped_column(default=False)
    fresh_note: Mapped[str | None] = mapped_column(Text)

    ingredients: Mapped[list["RecipeIngredient"]] = relationship(
        order_by="RecipeIngredient.position", cascade="all, delete-orphan"
    )


class RecipeIngredient(IdMixin, Base):
    __tablename__ = "recipe_ingredients"

    recipe_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("recipes.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    food_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("foods.id"), index=True)
    label: Mapped[str] = mapped_column(String(200), default="")
    measure: Mapped[str] = mapped_column(String(120), default="")
    grams: Mapped[float | None]  # one serving; null when the measure cannot be converted

    food: Mapped[Food | None] = relationship()


class FavoriteRecipe(IdMixin, TimestampMixin, Base):
    __tablename__ = "favorite_recipes"
    __table_args__ = (UniqueConstraint("user_id", "recipe_id"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    recipe_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("recipes.id", ondelete="CASCADE"))


class MealPlan(IdMixin, TimestampMixin, Base):
    __tablename__ = "meal_plans"
    __table_args__ = (UniqueConstraint("user_id", "week_start"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    week_start: Mapped[date]
    servings: Mapped[int] = mapped_column(SmallInteger, default=1)

    days: Mapped[list["MealPlanDay"]] = relationship(
        back_populates="plan", order_by="MealPlanDay.day", cascade="all, delete-orphan"
    )
    shopping_list: Mapped["ShoppingList | None"] = relationship(cascade="all, delete-orphan")
    prep_tasks: Mapped[list["PrepTask"]] = relationship(
        order_by="PrepTask.position", cascade="all, delete-orphan"
    )


class MealPlanDay(IdMixin, Base):
    __tablename__ = "meal_plan_days"
    __table_args__ = (UniqueConstraint("plan_id", "day"),)

    plan_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("meal_plans.id", ondelete="CASCADE"), index=True
    )
    day: Mapped[date] = mapped_column(index=True)

    plan: Mapped[MealPlan] = relationship(back_populates="days")
    meals: Mapped[list["Meal"]] = relationship(
        back_populates="day", order_by="Meal.position", cascade="all, delete-orphan"
    )


class Meal(IdMixin, TimestampMixin, Base):
    """A planned meal. Its ingredients are a copy, so edits never touch the shared recipe."""

    __tablename__ = "meals"
    __table_args__ = (UniqueConstraint("day_id", "slot"),)

    user_id: Mapped[uuid.UUID] = user_fk()
    day_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("meal_plan_days.id", ondelete="CASCADE"), index=True
    )
    slot: Mapped[str] = mapped_column(String(20))
    position: Mapped[int] = mapped_column(SmallInteger)
    # Null when no catalogue recipe satisfies the user's exclusions for this slot.
    recipe_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("recipes.id"))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    customized: Mapped[bool] = mapped_column(Boolean, default=False)

    day: Mapped[MealPlanDay] = relationship(back_populates="meals")
    recipe: Mapped[Recipe | None] = relationship()
    ingredients: Mapped[list["MealIngredient"]] = relationship(
        order_by="MealIngredient.position", cascade="all, delete-orphan"
    )


class MealIngredient(IdMixin, Base):
    __tablename__ = "meal_ingredients"

    meal_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("meals.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(SmallInteger)
    food_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("foods.id"))
    label: Mapped[str] = mapped_column(String(200), default="")
    measure: Mapped[str] = mapped_column(String(120), default="")
    grams: Mapped[float | None]

    food: Mapped[Food | None] = relationship()


class ShoppingList(IdMixin, TimestampMixin, Base):
    __tablename__ = "shopping_lists"

    user_id: Mapped[uuid.UUID] = user_fk()
    plan_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("meal_plans.id", ondelete="CASCADE"), unique=True
    )

    items: Mapped[list["ShoppingListItem"]] = relationship(cascade="all, delete-orphan")


class ShoppingListItem(IdMixin, TimestampMixin, Base):
    __tablename__ = "shopping_list_items"

    list_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("shopping_lists.id", ondelete="CASCADE"), index=True
    )
    food_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("foods.id"))
    name: Mapped[str] = mapped_column(String(200))
    category: Mapped[str] = mapped_column(String(20))
    grams: Mapped[float | None]
    note: Mapped[str] = mapped_column(String(200), default="")
    checked: Mapped[bool] = mapped_column(default=False)
    is_manual: Mapped[bool] = mapped_column(default=False)
    in_pantry: Mapped[bool] = mapped_column(default=False)

    food: Mapped[Food | None] = relationship()


class PrepTask(IdMixin, Base):
    __tablename__ = "prep_tasks"
    __table_args__ = (CheckConstraint("minutes > 0", name="minutes"),)

    plan_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("meal_plans.id", ondelete="CASCADE"), index=True
    )
    key: Mapped[str] = mapped_column(String(120))
    position: Mapped[int] = mapped_column(SmallInteger)
    stage: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(200))
    detail: Mapped[str] = mapped_column(Text, default="")
    storage: Mapped[str] = mapped_column(Text, default="")
    start_minute: Mapped[int] = mapped_column(SmallInteger)
    minutes: Mapped[int] = mapped_column(SmallInteger)
    checked: Mapped[bool] = mapped_column(default=False)


class ExternalCache(IdMixin, TimestampMixin, Base):
    __tablename__ = "external_cache"
    __table_args__ = (UniqueConstraint("provider", "cache_key"),)

    provider: Mapped[str] = mapped_column(String(30))
    cache_key: Mapped[str] = mapped_column(String(300))
    payload: Mapped[Any] = mapped_column(JSONB)
