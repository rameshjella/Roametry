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
    flight_demo_fallback_enabled: bool = True
    hotel_demo_fallback_enabled: bool = True
    amadeus_base_url: str = "https://test.api.amadeus.com"
    amadeus_client_id: str = ""
    amadeus_client_secret: str = ""
    amadeus_timeout_seconds: float = 8.0
    amadeus_cache_ttl_seconds: int = 300
    amadeus_cache_max_entries: int = 128
    weather_provider: str = "open_meteo"
    weather_base_url: str = "https://api.open-meteo.com/v1/forecast"
    weather_timeout_seconds: float = 4.0
    weather_cache_ttl_seconds: int = 900
    weather_cache_max_entries: int = 128
    weather_demo_fallback_enabled: bool = True
    destination_provider: str = "nominatim"
    destination_base_url: str = "https://nominatim.openstreetmap.org/search"
    destination_timeout_seconds: float = 5.0
    destination_cache_ttl_seconds: int = 300
    destination_cache_max_entries: int = 128
    destination_min_query_length: int = 2
    destination_default_limit: int = 8
    destination_max_limit: int = 10
    destination_user_agent: str = "Roametry-BUILD-40/1.0 (local)"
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
        flight_demo_fallback_enabled=_to_bool(
            os.getenv("ROAMETRY_FLIGHT_DEMO_FALLBACK_ENABLED"),
            True,
        ),
        hotel_demo_fallback_enabled=_to_bool(
            os.getenv("ROAMETRY_HOTEL_DEMO_FALLBACK_ENABLED"),
            True,
        ),
        amadeus_base_url=os.getenv(
            "ROAMETRY_AMADEUS_BASE_URL",
            "https://test.api.amadeus.com",
        ).strip(),
        amadeus_client_id=os.getenv("ROAMETRY_AMADEUS_CLIENT_ID", "").strip(),
        amadeus_client_secret=os.getenv("ROAMETRY_AMADEUS_CLIENT_SECRET", "").strip(),
        amadeus_timeout_seconds=_to_float(
            os.getenv("ROAMETRY_AMADEUS_TIMEOUT_SECONDS"),
            8.0,
            minimum=1.0,
        ),
        amadeus_cache_ttl_seconds=_to_int(
            os.getenv("ROAMETRY_AMADEUS_CACHE_TTL_SECONDS"),
            300,
            minimum=0,
        ),
        amadeus_cache_max_entries=_to_int(
            os.getenv("ROAMETRY_AMADEUS_CACHE_MAX_ENTRIES"),
            128,
            minimum=1,
        ),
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
        destination_provider=os.getenv("ROAMETRY_DESTINATION_PROVIDER", "nominatim").strip().lower(),
        destination_base_url=os.getenv(
            "ROAMETRY_DESTINATION_BASE_URL",
            "https://nominatim.openstreetmap.org/search",
        ).strip(),
        destination_timeout_seconds=_to_float(
            os.getenv("ROAMETRY_DESTINATION_TIMEOUT_SECONDS"),
            5.0,
            minimum=0.5,
        ),
        destination_cache_ttl_seconds=_to_int(
            os.getenv("ROAMETRY_DESTINATION_CACHE_TTL_SECONDS"),
            300,
            minimum=0,
        ),
        destination_cache_max_entries=_to_int(
            os.getenv("ROAMETRY_DESTINATION_CACHE_MAX_ENTRIES"),
            128,
            minimum=1,
        ),
        destination_min_query_length=_to_int(
            os.getenv("ROAMETRY_DESTINATION_MIN_QUERY_LENGTH"),
            2,
            minimum=1,
        ),
        destination_default_limit=_to_int(
            os.getenv("ROAMETRY_DESTINATION_DEFAULT_LIMIT"),
            8,
            minimum=1,
        ),
        destination_max_limit=_to_int(
            os.getenv("ROAMETRY_DESTINATION_MAX_LIMIT"),
            10,
            minimum=1,
        ),
        destination_user_agent=os.getenv(
            "ROAMETRY_DESTINATION_USER_AGENT",
            "Roametry-BUILD-40/1.0 (local)",
        ).strip(),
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
