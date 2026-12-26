import uuid
from datetime import date
from typing import Annotated, Literal, Self

from pydantic import EmailStr, Field, StringConstraints, field_validator, model_validator

from app.core.clock import is_timezone
from app.schemas.common import Input, Schema, Translated

Password = Annotated[str, StringConstraints(min_length=10, max_length=128, strip_whitespace=False)]
Allergen = Literal[
    "gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts",
    "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs",
]  # fmt: skip
Equipment = Literal[
    "dumbbells", "barbell", "rack", "bench", "kettlebell", "machines", "cables", "bands",
    "pullup_bar",
]  # fmt: skip
Locale = Literal["en", "it"]
Goal = Literal[
    "build_strength", "build_muscle", "general_fitness", "endurance", "mobility", "build_habit"
]
ReminderKind = Literal["workout", "meal_plan", "sunday_prep", "log_workout", "weekly_review"]
Term = Annotated[str, StringConstraints(min_length=2, max_length=60, strip_whitespace=True)]


class RegisterInput(Input):
    email: EmailStr
    password: Password


class LoginInput(Input):
    email: EmailStr
    password: Annotated[str, StringConstraints(max_length=128, strip_whitespace=False)]


class ResetRequestInput(Input):
    email: EmailStr


class ResetConfirmInput(Input):
    token: str = Field(max_length=200)
    password: Password


class PasswordChangeInput(Input):
    current_password: Annotated[str, StringConstraints(max_length=128, strip_whitespace=False)]
    new_password: Password


class DeleteAccountInput(Input):
    password: Annotated[str, StringConstraints(max_length=128, strip_whitespace=False)]


class LocaleInput(Input):
    locale: Locale


class UserOut(Schema):
    id: uuid.UUID
    email: str
    onboarded: bool
    locale: Locale | None  # None until a language is saved


class AllergyItem(Schema):
    allergen: Allergen
    kind: Literal["allergy", "intolerance"] = "allergy"


class ExclusionsIO(Schema):
    exclusions: list[Term] = Field(max_length=60)
    allergies: list[AllergyItem] = Field(max_length=14)

    @field_validator("exclusions")
    @classmethod
    def unique_terms(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(term.lower() for term in value))

    @field_validator("allergies")
    @classmethod
    def unique_allergens(cls, value: list[AllergyItem]) -> list[AllergyItem]:
        return list({item.allergen: item for item in value}.values())


class ProfileInput(ExclusionsIO):
    first_name: Annotated[
        str, StringConstraints(min_length=1, max_length=80, strip_whitespace=True)
    ]
    date_of_birth: date
    sex: Literal["female", "male", "other"] | None = None
    height_cm: float = Field(ge=100, le=250)
    weight_kg: float | None = Field(default=None, ge=30, le=350)
    experience: Literal["beginner", "intermediate", "advanced"]
    goals: list[Goal] = Field(min_length=1)
    gym_access: Literal["full_gym", "home", "both"]
    equipment: list[Equipment]
    days_per_week: Literal[3, 4, 5]
    training_weekdays: list[Annotated[int, Field(ge=0, le=6)]]
    session_minutes: Literal[30, 45, 60, 75, 90, 105, 120]
    needs_professional_review: bool = False
    guardian_confirmed: bool = False
    diet: Literal["omnivore", "pescatarian", "vegetarian", "vegan"] = "omnivore"
    budget: Literal["low", "medium", "high"] = "medium"
    max_prep_minutes: int = Field(default=45, ge=15, le=120)
    servings: int = Field(default=1, ge=1, le=8)
    portion_scale: Literal[1, 1.25, 1.5] = 1
    pantry: list[Annotated[str, StringConstraints(max_length=60)]] = Field(
        default_factory=list, max_length=150
    )
    timezone: str = "Europe/Rome"

    @field_validator("goals", "equipment", "pantry")
    @classmethod
    def unique(cls, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))

    @field_validator("timezone")
    @classmethod
    def known_timezone(cls, value: str) -> str:
        if not is_timezone(value):
            raise ValueError("Unknown timezone")
        return value

    @model_validator(mode="after")
    def weekdays_match(self) -> Self:
        self.training_weekdays = sorted(set(self.training_weekdays))
        if len(self.training_weekdays) != self.days_per_week:
            raise ValueError(f"Choose exactly {self.days_per_week} training days")
        return self


class PolicyOut(Schema):
    is_minor: bool
    show_energy: bool
    allow_body_metrics: bool
    notices: list[Translated]


class ProfileOut(ProfileInput):
    age: int
    reminders: dict[ReminderKind, bool]
    policy: PolicyOut
