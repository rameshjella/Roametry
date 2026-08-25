from datetime import date

import pytest

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.trip_planning_service import TripPlanningService
from app.application.trip_scenario_service import TripScenarioService
from app.models.trips import (
    TripPlanningRequest,
    TripScenarioAdjustments,
    TripScenarioRequest,
    TripScenarioValidationError,
)
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider


def _base_request() -> TripPlanningRequest:
    return TripPlanningRequest(
        origin="HYD",
        destination="GOI",
        departure_date=date(2026, 12, 10),
        return_date=date(2026, 12, 13),
        travelers=2,
        rooms=1,
        trip_type="ROUND_TRIP",
    )


def test_scenario_service_returns_original_and_adjusted_payloads() -> None:
    planning = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    scenario = TripScenarioService(planning)

    original = planning.plan_trip(_base_request())
    request = TripScenarioRequest(
        base_request=_base_request(),
        selected_option_ids=[original.trip_options[0].trip_option_id],
        scenario=TripScenarioAdjustments(
            travelers=3,
            rooms=2,
            budget_limit=None,
            priority="BALANCED",
        ),
    )

    response = scenario.evaluate(request)

    assert response.original.slice == "BUILD-06_TRIP_PLANNING"
    assert response.adjusted.slice == "BUILD-06_TRIP_PLANNING"
    assert response.option_deltas


def test_scenario_service_calculates_total_differences_and_reasons() -> None:
    planning = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    scenario = TripScenarioService(planning)

    original = planning.plan_trip(_base_request())
    selected_id = original.trip_options[0].trip_option_id

    response = scenario.evaluate(
        TripScenarioRequest(
            base_request=_base_request(),
            selected_option_ids=[selected_id],
            scenario=TripScenarioAdjustments(
                travelers=4,
                rooms=2,
                budget_limit=None,
                priority="LOWEST_COST",
            ),
        )
    )

    delta = response.option_deltas[0]
    assert delta.trip_option_id == selected_id
    assert delta.absolute_total_change is not None
    assert delta.change_reasons


def test_scenario_service_budget_limit_can_produce_empty_adjusted_results() -> None:
    planning = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    scenario = TripScenarioService(planning)

    original = planning.plan_trip(_base_request())

    response = scenario.evaluate(
        TripScenarioRequest(
            base_request=_base_request(),
            selected_option_ids=[original.trip_options[0].trip_option_id],
            scenario=TripScenarioAdjustments(
                travelers=None,
                rooms=None,
                budget_limit=5000,
                priority="LOWEST_COST",
            ),
        )
    )

    assert response.adjusted.trip_options == []
    assert any("budget" in warning.lower() for warning in response.warnings)


def test_scenario_service_rejects_unknown_selected_option() -> None:
    planning = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    scenario = TripScenarioService(planning)

    with pytest.raises(TripScenarioValidationError) as exc:
        scenario.evaluate(
            TripScenarioRequest(
                base_request=_base_request(),
                selected_option_ids=["UNKNOWN-OPTION"],
                scenario=TripScenarioAdjustments(
                    travelers=None,
                    rooms=None,
                    budget_limit=None,
                    priority="BALANCED",
                ),
            )
        )

    assert any(item["code"] == "SELECTED_OPTION_NOT_FOUND" for item in exc.value.details)

