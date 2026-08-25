from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.application.trip_constraint_recovery_service import (
    TripConstraintRecoveryService,
    _RelaxationCandidate,
)
from app.application.trip_planning_service import TripPlanningService
from app.application.trip_preference_service import ConstraintAwarePlanningService
from app.models.trips import (
    ConstraintRecoveryRequest,
    MultiCityTripRequest,
    TravelPreferenceProfile,
)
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


def _single_trip_request(hard_constraints: dict) -> ConstraintRecoveryRequest:
    return ConstraintRecoveryRequest.model_validate(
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
                    "maximum_budget_inr": None,
                    "maximum_flight_stops": None,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                    **hard_constraints,
                },
                "soft_preferences": [],
                "avoid_preferences": [],
            },
            "recovery_limit": 3,
        }
    )


def _multi_city_payload() -> MultiCityTripRequest:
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


def _multi_city_request(hard_constraints: dict) -> ConstraintRecoveryRequest:
    return ConstraintRecoveryRequest(
        journey_kind="MULTI_CITY",
        base_request=None,
        multi_city_request=_multi_city_payload(),
        preference_profile=TravelPreferenceProfile.model_validate(
            {
                "priority": "BALANCED",
                "hard_constraints": {
                    "maximum_budget_inr": None,
                    "maximum_flight_stops": None,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                    **hard_constraints,
                },
            }
        ),
    )


def test_recovery_returns_suggestions_for_single_trip_when_hard_constraints_block_all() -> None:
    service = _service()
    request = _single_trip_request({"maximum_hotel_nightly_price": 5500})
    original_profile = request.preference_profile.model_copy(deep=True)

    result = service.evaluate(request)

    assert result.recovery_status == "RECOVERY_AVAILABLE"
    assert request.preference_profile == original_profile


def test_recovery_is_deterministic_for_identical_input() -> None:
    service = _service()
    request = _single_trip_request({"maximum_hotel_nightly_price": 5500})

    first = service.evaluate(request)
    second = service.evaluate(request)

    assert [s.suggestion_id for s in first.suggestions] == [s.suggestion_id for s in second.suggestions]


def test_recovery_supports_multi_city_path() -> None:
    service = _service()
    request = _multi_city_request({"maximum_flight_duration_minutes": 150})

    result = service.evaluate(request)

    assert result.original_outcome.journey_kind == "MULTI_CITY"


def test_single_trip_budget_diagnostic_is_journey_wide() -> None:
    service = _service()
    result = service.evaluate(_single_trip_request({"maximum_budget_inr": 24000}))

    assert result.recovery_status == "RECOVERY_AVAILABLE"
    suggestion = result.suggestions[0]
    assert suggestion.changed_constraint == "maximum_budget_inr"
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "JOURNEY_WIDE"
    assert suggestion.diagnostic.observed_value is not None
    assert suggestion.diagnostic.observed_value > suggestion.diagnostic.required_value


def test_single_trip_duration_diagnostic_is_flight_leg() -> None:
    service = _service()
    result = service.evaluate(_single_trip_request({"maximum_flight_duration_minutes": 100}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "FLIGHT_LEG"
    assert suggestion.diagnostic.leg_sequence == 1
    assert suggestion.diagnostic.required_value == 100
    assert suggestion.diagnostic.observed_value == 107


def test_single_trip_nightly_price_diagnostic_is_stay_scoped() -> None:
    service = _service()
    result = service.evaluate(_single_trip_request({"maximum_hotel_nightly_price": 5500}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "STAY"
    assert suggestion.diagnostic.stay_sequence == 1
    assert suggestion.diagnostic.required_value == 5500
    assert suggestion.diagnostic.observed_value == 6025


def test_single_trip_rating_diagnostic_is_stay_scoped() -> None:
    service = _service()
    result = service.evaluate(_single_trip_request({"minimum_hotel_rating": 4.5}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "STAY"
    assert suggestion.diagnostic.required_value == 4.5
    assert suggestion.diagnostic.observed_value == 4.1


def test_multi_city_duration_diagnostic_identifies_specific_leg() -> None:
    service = _service()
    result = service.evaluate(_multi_city_request({"maximum_flight_duration_minutes": 150}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "FLIGHT_LEG"
    assert suggestion.diagnostic.leg_sequence == 2
    assert suggestion.diagnostic.observed_value is not None
    assert suggestion.diagnostic.observed_value > 150


def test_multi_city_nightly_price_diagnostic_identifies_specific_stay() -> None:
    service = _service()
    result = service.evaluate(_multi_city_request({"maximum_hotel_nightly_price": 5800}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "STAY"
    assert suggestion.diagnostic.stay_sequence == 2
    assert suggestion.diagnostic.destination == "Goa"
    assert suggestion.diagnostic.required_value == 5800
    assert suggestion.diagnostic.observed_value == 6310


def test_multi_city_duration_diagnostic_handles_multiple_legs() -> None:
    service = _service()
    result = service.evaluate(_multi_city_request({"maximum_flight_duration_minutes": 90}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "MULTIPLE_LEGS"
    assert suggestion.diagnostic.affected_leg_sequences == [1, 2]


def test_multi_city_rating_diagnostic_handles_multiple_stays() -> None:
    service = _service()
    result = service.evaluate(_multi_city_request({"minimum_hotel_rating": 4.5}))

    suggestion = result.suggestions[0]
    assert suggestion.diagnostic is not None
    assert suggestion.diagnostic.scope == "MULTIPLE_STAYS"
    assert suggestion.diagnostic.affected_stay_sequences == [1, 2]


def test_unknown_scope_fallback_when_best_option_missing() -> None:
    service = _service()
    candidate = _RelaxationCandidate(
        constraint_id="maximum_budget_inr",
        original_value=1000,
        proposed_value=6000,
        relaxation_type="INCREASE_MAX",
        step_size=5000,
        affected_scope="Journey-wide",
    )

    diagnostic = service._build_recovery_diagnostic(candidate, "SINGLE_TRIP", None)
    assert diagnostic is not None
    assert diagnostic.scope == "UNKNOWN"


def test_unknown_scope_when_constraint_not_violated_by_recovered_option() -> None:
    service = _service()
    response = service._evaluate_with_preferences(
        "MULTI_CITY",
        _multi_city_request({}),
    )
    best_option = service._resolve_best_option("MULTI_CITY", response)
    assert best_option is not None

    candidate = _RelaxationCandidate(
        constraint_id="maximum_flight_stops",
        original_value=0,
        proposed_value=1,
        relaxation_type="INCREASE_MAX",
        step_size=1,
        affected_scope="Leg-level flights",
    )
    diagnostic = service._build_recovery_diagnostic(candidate, "MULTI_CITY", best_option)
    assert diagnostic is not None
    assert diagnostic.scope == "UNKNOWN"


def test_no_result_recovery_path_returns_no_recovery_found() -> None:
    service = _service()
    result = service.evaluate(
        _single_trip_request(
            {
                "maximum_budget_inr": 100,
                "maximum_hotel_nightly_price": 2000,
                "maximum_flight_duration_minutes": 30,
            }
        )
    )

    assert result.recovery_status == "NO_RECOVERY_FOUND"
    assert result.suggestions == []


def test_recovery_contract_remains_backward_compatible() -> None:
    service = _service()
    result = service.evaluate(_single_trip_request({"maximum_budget_inr": 24000}))

    first = result.suggestions[0]
    payload = first.model_dump()
    assert "affected_scope" in payload
    assert "what_changed" in payload
    assert "why_it_helps" in payload
