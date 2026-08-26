from app.config.settings import _to_bool, _to_csv_list, load_settings


def test_to_bool_defaults_and_parsing() -> None:
    assert _to_bool(None, True) is True
    assert _to_bool(None, False) is False
    assert _to_bool("true", False) is True
    assert _to_bool("YES", False) is True
    assert _to_bool("0", True) is False


def test_to_csv_list_parsing() -> None:
    parsed = _to_csv_list("http://a.local, http://b.local", ("http://fallback.local",))

    assert parsed == ("http://a.local", "http://b.local")


def test_load_settings_reads_environment(monkeypatch) -> None:
    monkeypatch.setenv("ROAMETRY_ENV", "test")
    monkeypatch.setenv("ROAMETRY_DEMO_MODE", "false")
    monkeypatch.setenv("ROAMETRY_FLIGHT_PROVIDER", "demo")
    monkeypatch.setenv("ROAMETRY_HOTEL_PROVIDER", "demo")
    monkeypatch.setenv("ROAMETRY_REAL_DATA_ENABLED", "true")
    monkeypatch.setenv("ROAMETRY_FLIGHT_DEMO_FALLBACK_ENABLED", "false")
    monkeypatch.setenv("ROAMETRY_HOTEL_DEMO_FALLBACK_ENABLED", "false")
    monkeypatch.setenv("ROAMETRY_AMADEUS_BASE_URL", "https://test.api.amadeus.com")
    monkeypatch.setenv("ROAMETRY_AMADEUS_CLIENT_ID", "client-id")
    monkeypatch.setenv("ROAMETRY_AMADEUS_CLIENT_SECRET", "client-secret")
    monkeypatch.setenv("ROAMETRY_AMADEUS_TIMEOUT_SECONDS", "9")
    monkeypatch.setenv("ROAMETRY_AMADEUS_CACHE_TTL_SECONDS", "140")
    monkeypatch.setenv("ROAMETRY_AMADEUS_CACHE_MAX_ENTRIES", "48")
    monkeypatch.setenv("ROAMETRY_WEATHER_PROVIDER", "open_meteo")
    monkeypatch.setenv("ROAMETRY_WEATHER_BASE_URL", "https://api.open-meteo.com/v1/forecast")
    monkeypatch.setenv("ROAMETRY_WEATHER_TIMEOUT_SECONDS", "6")
    monkeypatch.setenv("ROAMETRY_WEATHER_CACHE_TTL_SECONDS", "120")
    monkeypatch.setenv("ROAMETRY_WEATHER_CACHE_MAX_ENTRIES", "32")
    monkeypatch.setenv("ROAMETRY_WEATHER_DEMO_FALLBACK_ENABLED", "false")
    monkeypatch.setenv("ROAMETRY_DESTINATION_PROVIDER", "nominatim")
    monkeypatch.setenv("ROAMETRY_DESTINATION_BASE_URL", "https://nominatim.openstreetmap.org/search")
    monkeypatch.setenv("ROAMETRY_DESTINATION_TIMEOUT_SECONDS", "7")
    monkeypatch.setenv("ROAMETRY_DESTINATION_CACHE_TTL_SECONDS", "111")
    monkeypatch.setenv("ROAMETRY_DESTINATION_CACHE_MAX_ENTRIES", "28")
    monkeypatch.setenv("ROAMETRY_DESTINATION_MIN_QUERY_LENGTH", "3")
    monkeypatch.setenv("ROAMETRY_DESTINATION_DEFAULT_LIMIT", "6")
    monkeypatch.setenv("ROAMETRY_DESTINATION_MAX_LIMIT", "12")
    monkeypatch.setenv("ROAMETRY_DESTINATION_USER_AGENT", "Roametry-Test-Agent")
    monkeypatch.setenv("ROAMETRY_LOG_LEVEL", "debug")
    monkeypatch.setenv("ROAMETRY_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")

    settings = load_settings()

    assert settings.environment == "test"
    assert settings.demo_mode is False
    assert settings.real_data_enabled is True
    assert settings.flight_provider == "demo"
    assert settings.hotel_provider == "demo"
    assert settings.flight_demo_fallback_enabled is False
    assert settings.hotel_demo_fallback_enabled is False
    assert settings.amadeus_base_url == "https://test.api.amadeus.com"
    assert settings.amadeus_client_id == "client-id"
    assert settings.amadeus_client_secret == "client-secret"
    assert settings.amadeus_timeout_seconds == 9.0
    assert settings.amadeus_cache_ttl_seconds == 140
    assert settings.amadeus_cache_max_entries == 48
    assert settings.weather_provider == "open_meteo"
    assert settings.weather_base_url == "https://api.open-meteo.com/v1/forecast"
    assert settings.weather_timeout_seconds == 6.0
    assert settings.weather_cache_ttl_seconds == 120
    assert settings.weather_cache_max_entries == 32
    assert settings.weather_demo_fallback_enabled is False
    assert settings.destination_provider == "nominatim"
    assert settings.destination_base_url == "https://nominatim.openstreetmap.org/search"
    assert settings.destination_timeout_seconds == 7.0
    assert settings.destination_cache_ttl_seconds == 111
    assert settings.destination_cache_max_entries == 28
    assert settings.destination_min_query_length == 3
    assert settings.destination_default_limit == 6
    assert settings.destination_max_limit == 12
    assert settings.destination_user_agent == "Roametry-Test-Agent"
    assert settings.log_level == "DEBUG"
    assert settings.allowed_origins == (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )
