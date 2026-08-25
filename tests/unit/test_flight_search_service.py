from datetime import date

import pytest

from app.application.flight_search_service import FlightSearchService
from app.models.flights import (
    FlightProviderError,
    FlightSearchRequest,
    FlightValidationError,
    ProviderFlightSearchRequest,
    ProviderSearchResult,
)
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.flight_provider import FlightProvider


class BrokenFlightProvider(FlightProvider):
    def search_flights(self, request: ProviderFlightSearchRequest) -> ProviderSearchResult:
        raise RuntimeError("provider down")


def test_service_returns_sorted_and_normalized_options() -> None:
    service = FlightSearchService(DemoFlightProvider())

    response = service.search(
        FlightSearchRequest(
            origin="blr",
            destination="del",
            departure_date=date(2026, 11, 3),
            return_date=date(2026, 11, 8),
            travelers=2,
            trip_type="ROUND_TRIP",
        )
    )

    assert response.request.origin == "BLR"
    assert response.request.destination == "DEL"
    assert response.source.source_mode == "DEMO"
    assert response.metadata.result_count == len(response.results)
    assert response.results == sorted(
        response.results,
        key=lambda option: (option.price.amount, option.duration_minutes, option.stops),
    )


def test_service_rejects_same_origin_destination() -> None:
    service = FlightSearchService(DemoFlightProvider())

    with pytest.raises(FlightValidationError) as exc:
        service.search(
            FlightSearchRequest(
                origin="DEL",
                destination="DEL",
                departure_date=date(2026, 11, 3),
                return_date=date(2026, 11, 8),
                travelers=1,
                trip_type="ROUND_TRIP",
            )
        )

    assert any(item["code"] == "ROUTE_INVALID" for item in exc.value.details)


def test_service_rejects_invalid_return_date() -> None:
    service = FlightSearchService(DemoFlightProvider())

    with pytest.raises(FlightValidationError) as exc:
        service.search(
            FlightSearchRequest(
                origin="DEL",
                destination="BLR",
                departure_date=date(2026, 11, 9),
                return_date=date(2026, 11, 8),
                travelers=1,
                trip_type="ROUND_TRIP",
            )
        )

    assert any(item["code"] == "RETURN_DATE_INVALID" for item in exc.value.details)


def test_service_maps_provider_failure() -> None:
    service = FlightSearchService(BrokenFlightProvider())

    with pytest.raises(FlightProviderError):
        service.search(
            FlightSearchRequest(
                origin="DEL",
                destination="BLR",
                departure_date=date(2026, 11, 9),
                return_date=None,
                travelers=1,
                trip_type="ONE_WAY",
            )
        )

