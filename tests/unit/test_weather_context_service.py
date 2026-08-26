from datetime import UTC, date, datetime

from app.application.weather_context_service import WeatherContextService
from app.models.weather import (
    ProviderWeatherDay,
    ProviderWeatherRequest,
    ProviderWeatherResult,
    WeatherContextRequest,
    WeatherProviderError,
)
from app.providers.weather_provider import WeatherProvider


class StubLiveProvider(WeatherProvider):
    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        return ProviderWeatherResult(
            source_mode="LIVE",
            provider_id="open_meteo",
            provider_name="Open-Meteo",
            latitude=request.latitude,
            longitude=request.longitude,
            timezone="Asia/Kolkata",
            retrieved_at=datetime(2026, 8, 26, 10, 0, tzinfo=UTC),
            days=[
                ProviderWeatherDay(
                    date=request.start_date,
                    temperature_max_c=31.2,
                    temperature_min_c=25.1,
                    precipitation_probability_max_pct=72.0,
                )
            ],
            warnings=[],
        )


class StubFailingProvider(WeatherProvider):
    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        raise WeatherProviderError("provider timeout")


class StubDemoProvider(WeatherProvider):
    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        return ProviderWeatherResult(
            source_mode="DEMO",
            provider_id="demo_weather_provider",
            provider_name="Roametry Demo Weather",
            latitude=request.latitude,
            longitude=request.longitude,
            timezone="Asia/Kolkata",
            retrieved_at=datetime(2026, 8, 26, 10, 5, tzinfo=UTC),
            days=[
                ProviderWeatherDay(
                    date=request.start_date,
                    temperature_max_c=29.0,
                    temperature_min_c=24.0,
                    precipitation_probability_max_pct=40.0,
                )
            ],
            warnings=["Using demo weather context."],
        )


def test_weather_context_live_data_with_provenance() -> None:
    service = WeatherContextService(StubLiveProvider())

    response = service.get_context(
        WeatherContextRequest(
            destination_city="Goa",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 13),
        )
    )

    assert response.provenance.data_status == "LIVE"
    assert response.provenance.source == "Open-Meteo"
    assert response.location is not None
    assert response.location.city == "Goa"
    assert response.days


def test_weather_context_uses_demo_fallback_when_live_fails() -> None:
    service = WeatherContextService(
        StubFailingProvider(),
        demo_fallback_provider=StubDemoProvider(),
        allow_demo_fallback=True,
    )

    response = service.get_context(
        WeatherContextRequest(
            destination_city="Goa",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 12),
        )
    )

    assert response.provenance.data_status == "DEMO"
    assert response.days
    assert any("Live weather unavailable" in warning for warning in response.warnings)


def test_weather_context_unavailable_for_unknown_destination() -> None:
    service = WeatherContextService(StubLiveProvider())

    response = service.get_context(
        WeatherContextRequest(
            destination_city="Atlantis",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 12),
        )
    )

    assert response.provenance.data_status == "UNAVAILABLE"
    assert response.location is None
    assert response.days == []

