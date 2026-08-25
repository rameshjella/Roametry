from datetime import date

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.application.trip_planning_service import TripPlanningService
from app.application.trip_preference_service import ConstraintAwarePlanningService
from app.models.trips import (
    MultiCityTripRequest,
    TravelPreferenceProfile,
    TripHardConstraints,
    TripPlanningRequest,
)
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider


def _service() -> ConstraintAwarePlanningService:
    trip_service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    multi_service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    return ConstraintAwarePlanningService(trip_service, multi_service)


def test_trip_preference_scoring_is_deterministic() -> None:
    service = _service()
    request = TripPlanningRequest(
        origin="HYD",
        destination="GOI",
        departure_date=date(2026, 12, 10),
        return_date=date(2026, 12, 13),
        travelers=2,
        rooms=1,
        trip_type="ROUND_TRIP",
    )
    preferences = TravelPreferenceProfile.model_validate(
        {
            "priority": "COMFORT",
            "hard_constraints": {
                "maximum_budget_inr": 70000,
                "maximum_flight_stops": 1,
            },
            "soft_preferences": [
                {"preference_id": "FEWER_STOPS", "importance": "HIGH"},
                {"preference_id": "HIGHER_HOTEL_RATING", "importance": "MEDIUM"},
            ],
            "avoid_preferences": [{"preference_id": "AVOID_LONG_FLIGHTS", "importance": "LOW"}],
        }
    )

    first = service.plan_trip_with_preferences(request, preferences)
    second = service.plan_trip_with_preferences(request, preferences)

    first_projection = [
        (item.trip_option_id, item.decision_fit.score, item.decision_fit.eligible)
        for item in first.evaluated_options
    ]
    second_projection = [
        (item.trip_option_id, item.decision_fit.score, item.decision_fit.eligible)
        for item in second.evaluated_options
    ]

    assert first_projection == second_projection


def test_trip_preference_hard_constraints_can_eliminate_all_options() -> None:
    service = _service()
    request = TripPlanningRequest(
        origin="HYD",
        destination="GOI",
        departure_date=date(2026, 12, 10),
        return_date=date(2026, 12, 13),
        travelers=2,
        rooms=1,
        trip_type="ROUND_TRIP",
    )
    preferences = TravelPreferenceProfile(
        hard_constraints=TripHardConstraints(maximum_budget_inr=100)
    )

    result = service.plan_trip_with_preferences(request, preferences)

    assert result.summary.filtered_out_candidates == result.summary.total_candidates
    assert all(not item.decision_fit.eligible for item in result.evaluated_options)


def test_trip_preference_partial_evaluation_marks_unavailable_preferences() -> None:
    service = _service()
    request = TripPlanningRequest(
        origin="HYD",
        destination="GOI",
        departure_date=date(2026, 12, 10),
        return_date=date(2026, 12, 13),
        travelers=2,
        rooms=1,
        trip_type="ROUND_TRIP",
    )
    preferences = TravelPreferenceProfile.model_validate(
        {
            "soft_preferences": [
                {"preference_id": "BETTER_LOCATION", "importance": "MEDIUM"},
                {"preference_id": "LOWER_TOTAL_COST", "importance": "MEDIUM"},
            ]
        }
    )

    result = service.plan_trip_with_preferences(request, preferences)

    assert result.evaluated_options
    assert all(item.decision_fit.preference_matches for item in result.evaluated_options)


def test_multi_city_leg_level_stops_constraint_violation_is_explained() -> None:
    service = _service()
    request = MultiCityTripRequest.model_validate(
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
    preferences = TravelPreferenceProfile(
        hard_constraints=TripHardConstraints(maximum_flight_stops=0)
    )

    result = service.plan_multi_city_with_preferences(request, preferences)

    assert result.evaluated_options
    violations = [
        check
        for option in result.evaluated_options
        for check in option.decision_fit.hard_constraints
        if check.constraint_id == "maximum_flight_stops"
    ]
    assert violations

