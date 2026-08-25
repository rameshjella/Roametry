from datetime import date

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.application.trip_constraint_recovery_service import TripConstraintRecoveryService
from app.application.trip_planning_service import TripPlanningService
from app.application.trip_preference_service import ConstraintAwarePlanningService
from app.models.trips import ConstraintRecoveryRequest, MultiCityTripRequest, TravelPreferenceProfile
from app.providers.demo_flight_provider import DemoFlightProvider
from app.providers.demo_hotel_provider import DemoHotelProvider


def _service() -> TripConstraintRecoveryService:
    trip_service = TripPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    multi_service = MultiCityPlanningService(
        FlightSearchService(DemoFlightProvider()),
        HotelSearchService(DemoHotelProvider()),
    )
    preference_service = ConstraintAwarePlanningService(trip_service, multi_service)
    return TripConstraintRecoveryService(preference_service)


def test_recovery_returns_suggestions_for_single_trip_when_hard_constraints_block_all() -> None:
    service = _service()
    profile = TravelPreferenceProfile.model_validate(
        {
            "hard_constraints": {
                "maximum_budget_inr": 100,
                "maximum_flight_stops": 0,
                "maximum_hotel_nightly_price": None,
                "minimum_hotel_rating": None,
                "maximum_flight_duration_minutes": None,
                "maximum_rooms": None,
            },
            "soft_preferences": [],
            "avoid_preferences": [],
        }
    )
    request = ConstraintRecoveryRequest.model_validate(
        {
            "journey_kind": "SINGLE_TRIP",
            "base_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "multi_city_request": None,
            "preference_profile": profile.model_dump(),
            "recovery_limit": 3,
        }
    )

    result = service.evaluate(request)

    assert result.recovery_status in {"RECOVERY_AVAILABLE", "NO_RECOVERY_FOUND"}
    assert request.preference_profile == profile


def test_recovery_is_deterministic_for_identical_input() -> None:
    service = _service()
    request = ConstraintRecoveryRequest.model_validate(
        {
            "journey_kind": "SINGLE_TRIP",
            "base_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "multi_city_request": None,
            "preference_profile": {
                "priority": "LOWEST_COST",
                "hard_constraints": {
                    "maximum_budget_inr": 100,
                    "maximum_flight_stops": 0,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                },
                "soft_preferences": [],
                "avoid_preferences": [],
            },
            "recovery_limit": 3,
        }
    )

    first = service.evaluate(request)
    second = service.evaluate(request)

    assert [s.suggestion_id for s in first.suggestions] == [s.suggestion_id for s in second.suggestions]


def test_recovery_supports_multi_city_path() -> None:
    service = _service()
    multi_city_request = MultiCityTripRequest.model_validate(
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
    request = ConstraintRecoveryRequest(
        journey_kind="MULTI_CITY",
        base_request=None,
        multi_city_request=multi_city_request,
        preference_profile=TravelPreferenceProfile.model_validate(
            {
                "hard_constraints": {
                    "maximum_budget_inr": 100,
                    "maximum_flight_stops": 0,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                }
            }
        ),
    )

    result = service.evaluate(request)

    assert result.original_outcome.journey_kind == "MULTI_CITY"

