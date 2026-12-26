from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["production", "development", "test"] = "production"
    database_url: str
    jwt_secret: str = Field(min_length=32)
    app_url: str = "http://localhost:8080"
    cors_origins: str = ""
    # Secure cookies need HTTPS. Browsers make an exception for http://localhost only.
    cookie_secure: bool = True
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    rate_limit_enabled: bool = True
    background_sync: bool = True

    usda_api_key: str = ""
    themealdb_api_key: str = "1"
    external_user_agent: str = "FiveplateFitness/1.0"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from: str = ""

    @property
    def allowed_origins(self) -> list[str]:
        extra = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        return [self.app_url.rstrip("/"), *extra]

    @model_validator(mode="after")
    def reject_placeholder_secret(self) -> "Settings":
        if self.environment == "production" and "change-me" in self.jwt_secret:
            raise ValueError("JWT_SECRET still has its placeholder value")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
