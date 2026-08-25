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
    monkeypatch.setenv("ROAMETRY_LOG_LEVEL", "debug")
    monkeypatch.setenv("ROAMETRY_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")

    settings = load_settings()

    assert settings.environment == "test"
    assert settings.demo_mode is False
    assert settings.flight_provider == "demo"
    assert settings.hotel_provider == "demo"
    assert settings.log_level == "DEBUG"
    assert settings.allowed_origins == (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )
