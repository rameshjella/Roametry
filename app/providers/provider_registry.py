"""Provider factory registry for travel discovery domains."""

from app.config.settings import AppSettings
from app.providers.destination_provider import DestinationProvider
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.demo_weather_provider import DemoWeatherProvider
from app.providers.flight_provider import FlightProvider
from app.providers.hotel_provider import HotelProvider
from app.providers.nominatim_destination_provider import NominatimDestinationProvider
from app.providers.open_meteo_weather_provider import OpenMeteoWeatherProvider
from app.providers.weather_provider import WeatherProvider


def build_flight_provider(settings: AppSettings) -> FlightProvider:
    # BUILD-04 stays in deterministic demo mode even when demo_mode is false,
    # because no live provider is connected yet.
    _ = settings
    return DemoFlightProvider()


def build_hotel_provider(settings: AppSettings) -> HotelProvider:
    # BUILD-05 stays in deterministic demo mode even when demo_mode is false,
    # because no live provider is connected yet.
    _ = settings
    return DemoHotelProvider()


def build_weather_provider(settings: AppSettings) -> WeatherProvider:
    if settings.real_data_enabled and settings.weather_provider == "open_meteo":
        return OpenMeteoWeatherProvider(
            base_url=settings.weather_base_url,
            timeout_seconds=settings.weather_timeout_seconds,
            cache_ttl_seconds=settings.weather_cache_ttl_seconds,
            cache_max_entries=settings.weather_cache_max_entries,
        )
    return DemoWeatherProvider()


def build_demo_weather_provider() -> WeatherProvider:
    return DemoWeatherProvider()


def build_destination_provider(settings: AppSettings) -> DestinationProvider:
    if settings.destination_provider == "nominatim":
        return NominatimDestinationProvider(
            base_url=settings.destination_base_url,
            timeout_seconds=settings.destination_timeout_seconds,
            cache_ttl_seconds=settings.destination_cache_ttl_seconds,
            cache_max_entries=settings.destination_cache_max_entries,
            user_agent=settings.destination_user_agent,
        )

    # BUILD-40 supports Nominatim as the real provider path.
    return NominatimDestinationProvider(
        base_url=settings.destination_base_url,
        timeout_seconds=settings.destination_timeout_seconds,
        cache_ttl_seconds=settings.destination_cache_ttl_seconds,
        cache_max_entries=settings.destination_cache_max_entries,
        user_agent=settings.destination_user_agent,
    )


