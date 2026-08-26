from datetime import date

import pytest

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.trip_planning_service import TripPlanningService
from app.models.flights import FlightProviderError, FlightSearchRequest
from app.models.hotels import HotelProviderError, HotelSearchRequest
from app.models.trips import (
    TripDestinationContext,
    TripPlanningIntent,
    TripPlanningRequest,
    TripPlanningValidationError,
)
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider


class AlwaysFailFlightService:
    def search(self, request: FlightSearchRequest):
        raise FlightProviderError("flight unavailable")


class AlwaysFailHotelService:
    def search(self, request: HotelSearchRequest):
        raise HotelProviderError("hotel unavailable")


def test_trip_service_composes_deterministic_trip_options() -> None:
    service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_trip(
        TripPlanningRequest(
            origin="HYD",
            destination="GOI",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 13),
            travelers=2,
            rooms=1,
            trip_type="ROUND_TRIP",
        )
    )

    assert response.planning_status == "COMPLETE"
    assert response.trip_options
    assert response.metadata.option_count <= response.metadata.option_limit == 5


def test_trip_service_pricing_is_transparent_and_not_double_counted() -> None:
    service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_trip(
        TripPlanningRequest(
            origin="HYD",
            destination="GOI",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 13),
            travelers=2,
            rooms=2,
            trip_type="ROUND_TRIP",
        )
    )

    option = response.trip_options[0]
    expected_total = round(option.pricing_summary.flight_total + option.pricing_summary.hotel_total, 2)
    assert option.pricing_summary.estimated_trip_total == expected_total
    assert option.pricing_summary.hotel_total == option.hotel.price.total_stay_price
    assert option.pricing_summary.flight_total == option.flight.price.amount


def test_trip_service_is_repeatable_for_identical_input() -> None:
    service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    request = TripPlanningRequest(
        origin="HYD",
        destination="GOI",
        departure_date=date(2026, 12, 10),
        return_date=date(2026, 12, 13),
        travelers=2,
        rooms=1,
        trip_type="ROUND_TRIP",
    )

    first = service.plan_trip(request)
    second = service.plan_trip(request)

    first_projection = [
        (item.trip_option_id, item.pricing_summary.estimated_trip_total, item.explanation)
        for item in first.trip_options
    ]
    second_projection = [
        (item.trip_option_id, item.pricing_summary.estimated_trip_total, item.explanation)
        for item in second.trip_options
    ]

    assert first_projection == second_projection


def test_trip_service_returns_partial_success_when_flight_fails() -> None:
    service = TripPlanningService(
        AlwaysFailFlightService(),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_trip(
        TripPlanningRequest(
            origin="HYD",
            destination="GOI",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 13),
            travelers=2,
            rooms=1,
            trip_type="ROUND_TRIP",
        )
    )

    assert response.planning_status == "PARTIAL_SUCCESS"
    assert response.trip_options == []
    assert any(item.domain == "flight" and item.status == "PROVIDER_ERROR" for item in response.domain_outcomes)


def test_trip_service_raises_validation_error_for_zero_night_trip() -> None:
    service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    with pytest.raises(TripPlanningValidationError) as exc:
        service.plan_trip(
            TripPlanningRequest(
                origin="HYD",
                destination="GOI",
                departure_date=date(2026, 12, 10),
                return_date=date(2026, 12, 10),
                travelers=2,
                rooms=1,
                trip_type="ROUND_TRIP",
            )
        )

    assert any(item["code"] == "ZERO_NIGHT_TRIP" for item in exc.value.details)


def test_trip_service_raises_when_both_domains_fail() -> None:
    service = TripPlanningService(AlwaysFailFlightService(), AlwaysFailHotelService())

    with pytest.raises(Exception):
        service.plan_trip(
            TripPlanningRequest(
                origin="HYD",
                destination="GOI",
                departure_date=date(2026, 12, 10),
                return_date=date(2026, 12, 13),
                travelers=2,
                rooms=1,
                trip_type="ROUND_TRIP",
            )
        )


def test_trip_service_preserves_destination_context_from_discovery() -> None:
    service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_trip(
        TripPlanningRequest(
            origin="HYD",
            destination="Goa",
            departure_date=date(2026, 12, 10),
            return_date=date(2026, 12, 13),
            travelers=2,
            rooms=1,
            trip_type="ROUND_TRIP",
            destination_context=TripDestinationContext(
                id="OpenStreetMap Nominatim:1001",
                name="Goa",
                city_or_locality="Goa",
                latitude=15.3004,
                longitude=74.0855,
                source="OpenStreetMap Nominatim",
                source_id="1001",
            ),
            trip_intent=TripPlanningIntent(
                pace="BALANCED",
                interests=["culture"],
                must_include=[],
                avoid=[],
            ),
        )
    )

    assert response.request.destination_context is not None
    assert response.request.destination_context.city_or_locality == "Goa"
    assert response.request.trip_intent is not None
    assert response.request.trip_intent.interests == ["culture"]


