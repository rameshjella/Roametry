"""Deterministic fallback provider for BUILD-39 weather context."""

from datetime import UTC, datetime, timedelta

from app.models.weather import (
    ProviderWeatherDay,
    ProviderWeatherRequest,
    ProviderWeatherResult,
)
from app.providers.weather_provider import WeatherProvider


class DemoWeatherProvider(WeatherProvider):
    provider_id = "demo_weather_provider"
    provider_name = "Roametry Demo Weather"

    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        days: list[ProviderWeatherDay] = []
        total_days = (request.end_date - request.start_date).days + 1
        if total_days <= 0:
            total_days = 1

        for offset in range(total_days):
            day = request.start_date + timedelta(days=offset)
            seed = _seed(request.latitude, request.longitude, offset)
            max_c = round(24 + (seed % 9) + ((offset % 3) * 0.4), 1)
            min_c = round(max_c - (5.5 + (seed % 3)), 1)
            rain = round(float((seed * 7) % 92), 1)
            days.append(
                ProviderWeatherDay(
                    date=day,
                    temperature_max_c=max_c,
                    temperature_min_c=min_c,
                    precipitation_probability_max_pct=rain,
                )
            )

        return ProviderWeatherResult(
            source_mode="DEMO",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            latitude=request.latitude,
            longitude=request.longitude,
            timezone="Asia/Kolkata",
            retrieved_at=datetime.now(UTC),
            days=days,
            warnings=["Using demo weather context. Live weather mode is disabled or unavailable."],
        )


def _seed(latitude: float, longitude: float, offset: int) -> int:
    lat = int(abs(latitude) * 100)
    lon = int(abs(longitude) * 100)
    return (lat * 31 + lon * 17 + (offset * 13)) % 100

