from datetime import date

import pytest

from app.models.weather import ProviderWeatherRequest, WeatherProviderError
from app.providers.open_meteo_weather_provider import OpenMeteoWeatherProvider


def test_open_meteo_provider_normalizes_daily_payload(monkeypatch: pytest.MonkeyPatch) -> None:
    provider = OpenMeteoWeatherProvider(cache_ttl_seconds=0)

    def fake_http_get_json(url: str) -> dict:
        assert "latitude=15.49" in url
        assert "longitude=73.82" in url
        return {
            "latitude": 15.49,
            "longitude": 73.82,
            "timezone": "Asia/Kolkata",
            "daily": {
                "time": ["2026-12-10", "2026-12-11"],
                "temperature_2m_max": [31.2, 30.5],
                "temperature_2m_min": [24.1, 23.4],
                "precipitation_probability_max": [70, 45],
            },
        }

    monkeypatch.setattr(provider, "_http_get_json", fake_http_get_json)

    result = provider.fetch_weather(
        ProviderWeatherRequest(
            latitude=15.49,
            longitude=73.82,
            start_date=date(2026, 12, 10),
            end_date=date(2026, 12, 11),
        )
    )

    assert result.source_mode == "LIVE"
    assert result.provider_id == "open_meteo"
    assert len(result.days) == 2
    assert result.days[0].temperature_max_c == 31.2
    assert result.days[0].precipitation_probability_max_pct == 70.0


def test_open_meteo_provider_rejects_missing_daily_payload(monkeypatch: pytest.MonkeyPatch) -> None:
    provider = OpenMeteoWeatherProvider(cache_ttl_seconds=0)
    monkeypatch.setattr(provider, "_http_get_json", lambda url: {"latitude": 1, "longitude": 2})

    with pytest.raises(WeatherProviderError):
        provider.fetch_weather(
            ProviderWeatherRequest(
                latitude=15.49,
                longitude=73.82,
                start_date=date(2026, 12, 10),
                end_date=date(2026, 12, 11),
            )
        )

