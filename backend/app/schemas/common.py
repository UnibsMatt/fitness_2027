from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict

from app.core.i18n import tr

# A response text that is stored or written in English and shown in the user's language.
Translated = Annotated[str, AfterValidator(tr)]


class Schema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
