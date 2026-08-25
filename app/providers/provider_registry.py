"""Provider factory registry for travel discovery domains."""

from app.config.settings import AppSettings
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.flight_provider import FlightProvider
from app.providers.hotel_provider import HotelProvider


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

