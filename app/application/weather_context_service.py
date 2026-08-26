"""Application service for BUILD-39 weather context orchestration."""

from typing import Literal, cast

from app.models.weather import (
    ProviderWeatherRequest,
    ProviderWeatherResult,
    WeatherContextRequest,
    WeatherContextResponse,
    WeatherLocation,
    WeatherProviderError,
    WeatherProvenance,
)
from app.providers.weather_provider import WeatherProvider

_CITY_COORDINATES: dict[str, tuple[float, float]] = {
    "BENGALURU": (12.9716, 77.5946),
    "MUMBAI": (19.0760, 72.8777),
    "DELHI": (28.6139, 77.2090),
    "HYDERABAD": (17.3850, 78.4867),
    "CHENNAI": (13.0827, 80.2707),
    "GOA": (15.4909, 73.8278),
    "KOLKATA": (22.5726, 88.3639),
    "PUNE": (18.5204, 73.8567),
    "JAIPUR": (26.9124, 75.7873),
}


class WeatherContextService:
    """Resolves location, fetches weather context, and normalizes provenance metadata."""

    def __init__(
        self,
        provider: WeatherProvider,
        *,
        demo_fallback_provider: WeatherProvider | None = None,
        allow_demo_fallback: bool = True,
    ) -> None:
        self._provider = provider
        self._demo_fallback_provider = demo_fallback_provider
        self._allow_demo_fallback = allow_demo_fallback

    def get_context(self, request: WeatherContextRequest) -> WeatherContextResponse:
        city_key = request.destination_city.strip().upper()
        coordinates = _CITY_COORDINATES.get(city_key)

        if coordinates is None:
            return WeatherContextResponse(
                destination_city=request.destination_city,
                departure_date=request.departure_date,
                return_date=request.return_date,
                location=None,
                days=[],
                provenance=WeatherProvenance(
                    source="city_coordinate_lookup",
                    source_type="system",
                    data_status="UNAVAILABLE",
                    freshness="UNAVAILABLE",
                    retrieved_at=None,
                    attribution=None,
                ),
                message=(
                    "Live weather is unavailable for this destination because coordinates are "
                    "not configured yet."
                ),
                warnings=[
                    "No location mapping exists for this destination in BUILD-39 weather scope."
                ],
            )

        provider_request = ProviderWeatherRequest(
            latitude=coordinates[0],
            longitude=coordinates[1],
            start_date=request.departure_date,
            end_date=request.return_date,
            timezone="auto",
        )

        try:
            provider_result = self._provider.fetch_weather(provider_request)
        except WeatherProviderError as exc:
            if self._allow_demo_fallback and self._demo_fallback_provider is not None:
                demo_result = self._demo_fallback_provider.fetch_weather(provider_request)
                warnings = [
                    f"Live weather unavailable right now. Showing demo weather context. ({_safe_reason(str(exc))})"
                ]
                warnings.extend(demo_result.warnings)
                return self._to_response(
                    request=request,
                    provider_result=demo_result,
                    warnings=warnings,
                    message="Live weather temporarily unavailable. Demo weather context is shown.",
                )

            return WeatherContextResponse(
                destination_city=request.destination_city,
                departure_date=request.departure_date,
                return_date=request.return_date,
                location=WeatherLocation(
                    city=request.destination_city,
                    latitude=coordinates[0],
                    longitude=coordinates[1],
                    timezone=None,
                ),
                days=[],
                provenance=WeatherProvenance(
                    source=type(self._provider).__name__,
                    source_type="external",
                    data_status="UNAVAILABLE",
                    freshness="UNAVAILABLE",
                    retrieved_at=None,
                    attribution="https://open-meteo.com/",
                ),
                message="Live weather is unavailable right now.",
                warnings=[_safe_reason(str(exc))],
            )

        if not provider_result.days:
            return self._to_response(
                request=request,
                provider_result=provider_result,
                warnings=provider_result.warnings,
                message="Weather provider returned no daily context for the selected dates.",
                force_unavailable=True,
            )

        return self._to_response(
            request=request,
            provider_result=provider_result,
            warnings=provider_result.warnings,
            message="Weather context loaded for your trip window.",
        )

    def _to_response(
        self,
        *,
        request: WeatherContextRequest,
        provider_result: ProviderWeatherResult,
        warnings: list[str],
        message: str,
        force_unavailable: bool = False,
    ) -> WeatherContextResponse:
        data_status: Literal["LIVE", "DEMO", "UNAVAILABLE"] = "UNAVAILABLE"
        freshness: Literal["RETRIEVED", "UNAVAILABLE", "UNKNOWN"] = "UNAVAILABLE"
        source_type: Literal["external", "demo", "system"] = "external"
        attribution = "https://open-meteo.com/"

        if not force_unavailable:
            if provider_result.source_mode == "LIVE":
                data_status = "LIVE"
                if provider_result.retrieved_at:
                    freshness = "RETRIEVED"
                else:
                    freshness = "UNKNOWN"
                source_type = "external"
            else:
                data_status = "DEMO"
                if provider_result.retrieved_at:
                    freshness = "RETRIEVED"
                else:
                    freshness = "UNKNOWN"
                source_type = "demo"
                attribution = None

        return WeatherContextResponse(
            destination_city=request.destination_city,
            departure_date=request.departure_date,
            return_date=request.return_date,
            location=WeatherLocation(
                city=request.destination_city,
                latitude=provider_result.latitude,
                longitude=provider_result.longitude,
                timezone=provider_result.timezone,
            ),
            days=provider_result.days,
            provenance=WeatherProvenance(
                source=provider_result.provider_name,
                source_type=cast(Literal["external", "demo", "system"], source_type),
                data_status=cast(Literal["LIVE", "DEMO", "UNAVAILABLE"], data_status),
                freshness=cast(Literal["RETRIEVED", "UNAVAILABLE", "UNKNOWN"], freshness),
                retrieved_at=provider_result.retrieved_at if not force_unavailable else None,
                attribution=attribution,
            ),
            message=message,
            warnings=warnings,
        )


def _safe_reason(raw: str) -> str:
    text = raw.strip()
    if not text:
        return "Weather provider request failed."
    return text[:180]

