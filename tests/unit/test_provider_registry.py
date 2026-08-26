from app.config.settings import AppSettings
from app.providers.amadeus_flight_provider import AmadeusFlightProvider
from app.providers.amadeus_hotel_provider import AmadeusHotelProvider
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider
from app.providers.provider_registry import build_flight_provider, build_hotel_provider
from app.providers.unavailable_flight_provider import UnavailableFlightProvider
from app.providers.unavailable_hotel_provider import UnavailableHotelProvider


def test_registry_returns_amadeus_providers_when_enabled() -> None:
    settings = AppSettings(
        real_data_enabled=True,
        flight_provider="amadeus",
        hotel_provider="amadeus",
        amadeus_client_id="id",
        amadeus_client_secret="secret",
    )

    assert isinstance(build_flight_provider(settings), AmadeusFlightProvider)
    assert isinstance(build_hotel_provider(settings), AmadeusHotelProvider)


def test_registry_returns_demo_providers_when_demo_selected() -> None:
    settings = AppSettings(flight_provider="demo", hotel_provider="demo")

    assert isinstance(build_flight_provider(settings), DemoFlightProvider)
    assert isinstance(build_hotel_provider(settings), DemoHotelProvider)


def test_registry_can_disable_demo_fallback() -> None:
    settings = AppSettings(
        real_data_enabled=False,
        flight_provider="amadeus",
        hotel_provider="amadeus",
        flight_demo_fallback_enabled=False,
        hotel_demo_fallback_enabled=False,
    )

    assert isinstance(build_flight_provider(settings), UnavailableFlightProvider)
    assert isinstance(build_hotel_provider(settings), UnavailableHotelProvider)

