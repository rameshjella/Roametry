from datetime import date

import pytest

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.models.flights import FlightSearchRequest
from app.models.hotels import HotelProviderError, HotelSearchRequest
from app.models.trips import MultiCityPlanningValidationError, MultiCityTripRequest
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider


class FailSecondHotelSearchService:
    def __init__(self) -> None:
        self._calls = 0

    def search(self, request: HotelSearchRequest):
        self._calls += 1
        if self._calls == 2:
            raise HotelProviderError("hotel unavailable")
        return HotelSearchService(DemoHotelProvider()).search(request)


class EmptyFlightSearchService:
    def search(self, request: FlightSearchRequest):
        return FlightSearchService(DemoFlightProvider()).search(
            FlightSearchRequest(
                origin="ZZZ",
                destination=request.destination,
                departure_date=request.departure_date,
                return_date=None,
                travelers=request.travelers,
                trip_type="ONE_WAY",
            )
        )


def build_request() -> MultiCityTripRequest:
    return MultiCityTripRequest.model_validate(
        {
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ONE_WAY",
            "priority": "BALANCED",
            "budget_limit": None,
            "legs": [
                {
                    "sequence": 1,
                    "origin": "HYD",
                    "destination": "DEL",
                    "departure_date": "2026-12-10",
                },
                {
                    "sequence": 2,
                    "origin": "DEL",
                    "destination": "GOI",
                    "departure_date": "2026-12-13",
                },
            ],
            "stays": [
                {
                    "sequence": 1,
                    "destination": "DEL",
                    "check_in_date": "2026-12-10",
                    "check_out_date": "2026-12-13",
                    "travelers": None,
                    "rooms": None,
                },
                {
                    "sequence": 2,
                    "destination": "GOI",
                    "check_in_date": "2026-12-13",
                    "check_out_date": "2026-12-16",
                    "travelers": None,
                    "rooms": None,
                },
            ],
        }
    )


def test_multi_city_service_returns_deterministic_complete_options() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    request = build_request().model_copy(deep=True)
    request.priority = "LOWEST_COST"
    response = service.plan_journey(request)

    assert response.planning_status == "COMPLETE"
    assert response.trip_options
    assert response.metadata.option_count <= response.metadata.option_limit == 8
    totals = [item.pricing_summary.estimated_trip_total for item in response.trip_options]
    assert totals == sorted(totals)


def test_multi_city_service_aggregates_pricing_transparently() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_journey(build_request())
    option = response.trip_options[0]

    expected_transport = round(sum(item.flight.price.amount for item in option.legs), 2)
    expected_accommodation = round(
        sum(item.hotel.price.total_stay_price for item in option.stays), 2
    )
    expected_total = round(expected_transport + expected_accommodation, 2)

    assert option.pricing_summary.flight_total == expected_transport
    assert option.pricing_summary.hotel_total == expected_accommodation
    assert option.pricing_summary.estimated_trip_total == expected_total


def test_multi_city_service_rejects_invalid_leg_continuity() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    request = build_request().model_copy(deep=True)
    request.legs[1].origin = "BOM"

    with pytest.raises(MultiCityPlanningValidationError) as exc:
        service.plan_journey(request)

    assert any(item["code"] == "LEG_CONTINUITY_INVALID" for item in exc.value.details)


def test_multi_city_service_rejects_invalid_stay_dates() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    request = build_request().model_copy(deep=True)
    request.stays[0].check_in_date = date(2026, 12, 13)
    request.stays[0].check_out_date = date(2026, 12, 13)

    with pytest.raises(MultiCityPlanningValidationError) as exc:
        service.plan_journey(request)

    assert any(item["code"] == "STAY_DATE_INVALID" for item in exc.value.details)


def test_multi_city_service_rejects_stay_destination_mismatch() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    request = build_request().model_copy(deep=True)
    request.stays[0].destination = "Jaipur"

    with pytest.raises(MultiCityPlanningValidationError) as exc:
        service.plan_journey(request)

    assert any(item["code"] == "STAY_DESTINATION_MISMATCH" for item in exc.value.details)


def test_multi_city_service_is_repeatable_for_identical_input() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    request = build_request()

    first = service.plan_journey(request)
    second = service.plan_journey(request)

    first_projection = [
        (item.multi_city_option_id, item.pricing_summary.estimated_trip_total)
        for item in first.trip_options
    ]
    second_projection = [
        (item.multi_city_option_id, item.pricing_summary.estimated_trip_total)
        for item in second.trip_options
    ]

    assert first_projection == second_projection


def test_multi_city_service_returns_partial_success_when_a_stay_fails() -> None:
    service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        FailSecondHotelSearchService(),
    )

    response = service.plan_journey(build_request())

    assert response.planning_status == "PARTIAL_SUCCESS"
    assert response.trip_options == []
    assert any(
        item.scope == "STAY" and item.sequence == 2 and item.status == "PROVIDER_ERROR"
        for item in response.domain_outcomes
    )


def test_multi_city_service_returns_empty_when_domains_succeed_but_no_options() -> None:
    service = MultiCityPlanningService(
        EmptyFlightSearchService(),
        HotelSearchService(DemoHotelProvider()),
    )

    response = service.plan_journey(build_request())

    assert response.planning_status == "EMPTY"
    assert response.trip_options == []

