from datetime import date

from app.models.flights import ProviderFlightSearchRequest
from app.providers.demo_flight_provider import DemoFlightProvider


provider = DemoFlightProvider()


def test_demo_provider_is_deterministic_for_same_request() -> None:
    request = ProviderFlightSearchRequest(
        origin="BLR",
        destination="DEL",
        departure_date=date(2026, 11, 10),
        return_date=date(2026, 11, 15),
        travelers=2,
        trip_type="ROUND_TRIP",
    )

    first = provider.search_flights(request)
    second = provider.search_flights(request)

    assert first.model_dump() == second.model_dump()
    assert first.source_mode == "DEMO"
    assert len(first.options) >= 1


def test_demo_provider_supports_empty_result_fixture() -> None:
    request = ProviderFlightSearchRequest(
        origin="ZZZ",
        destination="DEL",
        departure_date=date(2026, 11, 10),
        return_date=date(2026, 11, 12),
        travelers=1,
        trip_type="ROUND_TRIP",
    )

    result = provider.search_flights(request)

    assert result.options == []
    assert result.source_mode == "DEMO"
    assert result.warnings

