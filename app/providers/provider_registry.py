"""Provider factory registry for travel discovery domains."""

from app.config.settings import AppSettings
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.demo_weather_provider import DemoWeatherProvider
from app.providers.flight_provider import FlightProvider
from app.providers.hotel_provider import HotelProvider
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


