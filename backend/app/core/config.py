from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "PrivacyGuard AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"

    SUPABASE_URL: str = ""
    SUPABASE_PUBLISHABLE_KEY: str = ""

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = ""

    FRONTEND_URL: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file="backend/.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()