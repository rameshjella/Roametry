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


def _to_int(raw: str | None, default: int, *, minimum: int | None = None) -> int:
    if raw is None:
        return default
    try:
        value = int(raw.strip())
    except (TypeError, ValueError):
        return default
    if minimum is not None:
        return max(minimum, value)
    return value


def _to_float(raw: str | None, default: float, *, minimum: float | None = None) -> float:
    if raw is None:
        return default
    try:
        value = float(raw.strip())
    except (TypeError, ValueError):
        return default
    if minimum is not None:
        return max(minimum, value)
    return value


@dataclass(frozen=True)
class AppSettings:
    environment: str = "development"
    debug: bool = False
    log_level: str = "INFO"
    demo_mode: bool = True
    real_data_enabled: bool = False
    flight_provider: str = "demo"
    hotel_provider: str = "demo"
    weather_provider: str = "open_meteo"
    weather_base_url: str = "https://api.open-meteo.com/v1/forecast"
    weather_timeout_seconds: float = 4.0
    weather_cache_ttl_seconds: int = 900
    weather_cache_max_entries: int = 128
    weather_demo_fallback_enabled: bool = True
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
        real_data_enabled=_to_bool(os.getenv("ROAMETRY_REAL_DATA_ENABLED"), False),
        flight_provider=os.getenv("ROAMETRY_FLIGHT_PROVIDER", "demo").strip().lower(),
        hotel_provider=os.getenv("ROAMETRY_HOTEL_PROVIDER", "demo").strip().lower(),
        weather_provider=os.getenv("ROAMETRY_WEATHER_PROVIDER", "open_meteo").strip().lower(),
        weather_base_url=os.getenv(
            "ROAMETRY_WEATHER_BASE_URL", "https://api.open-meteo.com/v1/forecast"
        ).strip(),
        weather_timeout_seconds=_to_float(
            os.getenv("ROAMETRY_WEATHER_TIMEOUT_SECONDS"),
            4.0,
            minimum=0.5,
        ),
        weather_cache_ttl_seconds=_to_int(
            os.getenv("ROAMETRY_WEATHER_CACHE_TTL_SECONDS"),
            900,
            minimum=0,
        ),
        weather_cache_max_entries=_to_int(
            os.getenv("ROAMETRY_WEATHER_CACHE_MAX_ENTRIES"),
            128,
            minimum=1,
        ),
        weather_demo_fallback_enabled=_to_bool(
            os.getenv("ROAMETRY_WEATHER_DEMO_FALLBACK_ENABLED"),
            True,
        ),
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
