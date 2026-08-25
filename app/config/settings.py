"""Configuration loading for Roametry foundation build."""

from dataclasses import dataclass
import os


def _to_bool(raw: str | None, default: bool) -> bool:
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _to_csv_list(raw: str | None, default: tuple[str, ...]) -> tuple[str, ...]:
    if raw is None:
        return default
    values = tuple(item.strip() for item in raw.split(",") if item.strip())
    return values or default


@dataclass(frozen=True)
class AppSettings:
    environment: str = "development"
    debug: bool = False
    log_level: str = "INFO"
    demo_mode: bool = True
    flight_provider: str = "demo"
    hotel_provider: str = "demo"
    app_title: str = "Roametry"
    tagline: str = "Intelligent travel planning, designed around your journey."
    allowed_origins: tuple[str, ...] = (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )


def load_settings() -> AppSettings:
    return AppSettings(
        environment=os.getenv("ROAMETRY_ENV", "development"),
        debug=_to_bool(os.getenv("ROAMETRY_DEBUG"), False),
        log_level=os.getenv("ROAMETRY_LOG_LEVEL", "INFO").upper(),
        demo_mode=_to_bool(os.getenv("ROAMETRY_DEMO_MODE"), True),
        flight_provider=os.getenv("ROAMETRY_FLIGHT_PROVIDER", "demo").strip().lower(),
        hotel_provider=os.getenv("ROAMETRY_HOTEL_PROVIDER", "demo").strip().lower(),
        app_title=os.getenv("ROAMETRY_APP_TITLE", "Roametry"),
        tagline=os.getenv(
            "ROAMETRY_TAGLINE",
            "Intelligent travel planning, designed around your journey.",
        ),
        allowed_origins=_to_csv_list(
            os.getenv("ROAMETRY_ALLOWED_ORIGINS"),
            (
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ),
        ),
    )
