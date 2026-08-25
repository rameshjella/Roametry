"""Provider package for travel data adapters."""

from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.flight_provider import FlightProvider
from app.providers.hotel_provider import HotelProvider
from app.providers.provider_registry import build_flight_provider, build_hotel_provider


__all__ = [
    "FlightProvider",
    "HotelProvider",
    "build_flight_provider",
    "build_hotel_provider",
    "DemoFlightProvider",
    "DemoHotelProvider",
]
