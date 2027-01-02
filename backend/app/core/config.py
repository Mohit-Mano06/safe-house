from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Safe House API"
    app_env: str = "development"
    debug: bool = True

    database_url: str = (
        "postgresql+psycopg://safehouse:safehouse_dev@localhost:5432/safehouse"
    )
    frontend_url: str = "http://localhost:5173"

    safehouse_first_approved_email: str = ""
    firebase_project_id: str = ""
    firebase_service_account_path: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


settings = Settings()
