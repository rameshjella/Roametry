"""Provider package for travel data adapters."""

from app.config.settings import AppSettings
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.flight_provider import FlightProvider


def build_flight_provider(settings: AppSettings) -> FlightProvider:
    # BUILD-04 stays in deterministic demo mode even when demo_mode is false,
    # because no live provider is connected yet.
    _ = settings
    return DemoFlightProvider()


__all__ = ["FlightProvider", "build_flight_provider", "DemoFlightProvider"]
