"""Provider package for travel data adapters."""

from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.demo_weather_provider import DemoWeatherProvider
from app.providers.destination_provider import DestinationProvider
from app.providers.flight_provider import FlightProvider
from app.providers.hotel_provider import HotelProvider
from app.providers.amadeus_flight_provider import AmadeusFlightProvider
from app.providers.amadeus_hotel_provider import AmadeusHotelProvider
from app.providers.provider_registry import (
    build_destination_provider,
    build_demo_weather_provider,
    build_flight_provider,
    build_hotel_provider,
    build_weather_provider,
)
from app.providers.weather_provider import WeatherProvider


__all__ = [
    "FlightProvider",
    "HotelProvider",
    "WeatherProvider",
    "DestinationProvider",
    "build_destination_provider",
    "build_flight_provider",
    "build_hotel_provider",
    "build_weather_provider",
    "build_demo_weather_provider",
    "DemoFlightProvider",
    "DemoHotelProvider",
    "DemoWeatherProvider",
    "AmadeusFlightProvider",
    "AmadeusHotelProvider",
]
