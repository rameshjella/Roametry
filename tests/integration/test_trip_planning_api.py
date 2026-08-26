from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def multi_city_payload() -> dict:
    return {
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


def test_trip_planning_valid_request_returns_trip_options() -> None:
    response = client.post(
        "/api/v1/trips/plan",
        json={
            "origin": "HYD",
            "destination": "GOI",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-06_TRIP_PLANNING"
    assert payload["trip_options"]
    option = payload["trip_options"][0]
    assert option["pricing_summary"]["estimated_trip_total"] == round(
        option["pricing_summary"]["flight_total"] + option["pricing_summary"]["hotel_total"],
        2,
    )


def test_trip_planning_rejects_return_before_departure() -> None:
    response = client.post(
        "/api/v1/trips/plan",
        json={
            "origin": "HYD",
            "destination": "GOI",
            "departure_date": "2026-12-13",
            "return_date": "2026-12-10",
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["type"] == "VALIDATION_ERROR"


def test_trip_planning_empty_result_state() -> None:
    response = client.post(
        "/api/v1/trips/plan",
        json={
            "origin": "HYD",
            "destination": "NOWHERE",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["planning_status"] == "EMPTY"
    assert payload["trip_options"] == []


def test_trip_planning_partial_success_status(monkeypatch) -> None:
    from app.models.flights import FlightProviderError

    def raise_flight_provider_error(*args, **kwargs):
        raise FlightProviderError("down")

    monkeypatch.setattr(
        "app.application.flight_search_service.FlightSearchService.search",
        raise_flight_provider_error,
    )

    response = client.post(
        "/api/v1/trips/plan",
        json={
            "origin": "HYD",
            "destination": "GOI",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 207
    payload = response.json()
    assert payload["planning_status"] == "PARTIAL_SUCCESS"
    assert payload["trip_options"] == []
    assert any(item["domain"] == "flight" for item in payload["domain_outcomes"])


def test_trip_scenario_valid_request_returns_deltas() -> None:
    planned = client.post(
        "/api/v1/trips/plan",
        json={
            "origin": "HYD",
            "destination": "GOI",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
            "travelers": 2,
            "rooms": 1,
            "trip_type": "ROUND_TRIP",
        },
    )
    selected_id = planned.json()["trip_options"][0]["trip_option_id"]

    response = client.post(
        "/api/v1/trips/scenario",
        json={
            "base_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "selected_option_ids": [selected_id],
            "scenario": {
                "travelers": 3,
                "rooms": 2,
                "budget_limit": None,
                "priority": "BALANCED",
            },
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-07_TRIP_SCENARIO"
    assert payload["option_deltas"]


def test_trip_scenario_invalid_selected_option_returns_422() -> None:
    response = client.post(
        "/api/v1/trips/scenario",
        json={
            "base_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "selected_option_ids": ["NOT-VALID"],
            "scenario": {
                "travelers": None,
                "rooms": None,
                "budget_limit": None,
                "priority": "LOWEST_COST",
            },
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["type"] == "VALIDATION_ERROR"


def test_multi_city_plan_success_returns_composed_options() -> None:
    response = client.post("/api/v1/trips/multi-city/plan", json=multi_city_payload())

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-11_MULTI_CITY_PLANNING"
    assert payload["trip_options"]
    first_option = payload["trip_options"][0]
    assert first_option["route"] == "HYD -> DEL -> GOI"


def test_multi_city_plan_rejects_invalid_continuity() -> None:
    payload = multi_city_payload()
    payload["legs"][1]["origin"] = "BOM"

    response = client.post("/api/v1/trips/multi-city/plan", json=payload)

    assert response.status_code == 422
    detail = response.json()["error"]
    assert detail["type"] == "VALIDATION_ERROR"


def test_multi_city_plan_partial_result(monkeypatch) -> None:
    from app.models.hotels import HotelProviderError

    call_count = {"value": 0}

    original_search = __import__(
        "app.application.hotel_search_service", fromlist=["HotelSearchService"]
    ).HotelSearchService.search

    def wrapped_search(self, request):
        call_count["value"] += 1
        if call_count["value"] == 2:
            raise HotelProviderError("down")
        return original_search(self, request)

    monkeypatch.setattr(
        "app.application.hotel_search_service.HotelSearchService.search",
        wrapped_search,
    )

    response = client.post("/api/v1/trips/multi-city/plan", json=multi_city_payload())
    assert response.status_code == 207
    payload = response.json()
    assert payload["planning_status"] == "PARTIAL_SUCCESS"
    assert payload["trip_options"] == []


def test_multi_city_plan_empty_result() -> None:
    payload = multi_city_payload()
    payload["legs"][0]["origin"] = "ZZZ"
    payload["legs"][1]["origin"] = "DEL"

    response = client.post("/api/v1/trips/multi-city/plan", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["planning_status"] == "EMPTY"
    assert body["trip_options"] == []


def test_multi_city_response_contract_fields() -> None:
    response = client.post("/api/v1/trips/multi-city/plan", json=multi_city_payload())

    assert response.status_code == 200
    payload = response.json()
    assert "metadata" in payload
    assert "domain_outcomes" in payload
    assert "can_generate_complete_journeys" in payload


def test_plan_with_preferences_returns_ranked_evaluations() -> None:
    response = client.post(
        "/api/v1/trips/plan-with-preferences",
        json={
            "trip_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "preferences": {
                "priority": "COMFORT",
                "hard_constraints": {
                    "maximum_budget_inr": 60000,
                    "maximum_flight_stops": 1,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": 4.0,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                },
                "soft_preferences": [
                    {"preference_id": "FEWER_STOPS", "importance": "HIGH"},
                    {"preference_id": "HIGHER_HOTEL_RATING", "importance": "MEDIUM"},
                ],
                "avoid_preferences": [
                    {"preference_id": "AVOID_OVERNIGHT_FLIGHTS", "importance": "MEDIUM"}
                ],
            },
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-14_CONSTRAINT_AWARE_TRIP_PLANNING"
    assert payload["planning"]["slice"] == "BUILD-06_TRIP_PLANNING"
    assert payload["evaluated_options"]
    first = payload["evaluated_options"][0]
    assert "decision_fit" in first
    assert isinstance(first["decision_fit"]["score"], int)


def test_plan_with_preferences_handles_all_options_eliminated() -> None:
    response = client.post(
        "/api/v1/trips/plan-with-preferences",
        json={
            "trip_request": {
                "origin": "HYD",
                "destination": "GOI",
                "departure_date": "2026-12-10",
                "return_date": "2026-12-13",
                "travelers": 2,
                "rooms": 1,
                "trip_type": "ROUND_TRIP",
            },
            "preferences": {
                "priority": "LOWEST_COST",
                "hard_constraints": {
                    "maximum_budget_inr": 100,
                    "maximum_flight_stops": None,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                },
                "soft_preferences": [],
                "avoid_preferences": [],
            },
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["summary"]["filtered_out_candidates"] == payload["summary"]["total_candidates"]
    assert payload["summary"]["message"] == "No options currently satisfy all required constraints."


def test_multi_city_plan_with_preferences_returns_leg_aware_constraint_details() -> None:
    response = client.post(
        "/api/v1/trips/multi-city/plan-with-preferences",
        json={
            "trip_request": multi_city_payload(),
            "preferences": {
                "priority": "BALANCED",
                "hard_constraints": {
                    "maximum_budget_inr": None,
                    "maximum_flight_stops": 0,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                },
                "soft_preferences": [{"preference_id": "LOWER_TOTAL_COST", "importance": "MEDIUM"}],
                "avoid_preferences": [{"preference_id": "AVOID_STOPS", "importance": "HIGH"}],
            },
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-14_CONSTRAINT_AWARE_MULTI_CITY_PLANNING"
    assert payload["planning"]["slice"] == "BUILD-11_MULTI_CITY_PLANNING"
    assert payload["evaluated_options"]


def test_constraint_recovery_single_trip_contract() -> None:
    response = client.post(
        "/api/v1/trips/recovery",
        json={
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
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-15_CONSTRAINT_RECOVERY"
    assert payload["original_outcome"]["journey_kind"] == "SINGLE_TRIP"
    assert "recovery_status" in payload


def test_constraint_recovery_multi_city_contract() -> None:
    response = client.post(
        "/api/v1/trips/recovery",
        json={
            "journey_kind": "MULTI_CITY",
            "base_request": None,
            "multi_city_request": multi_city_payload(),
            "preference_profile": {
                "priority": "BALANCED",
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
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-15_CONSTRAINT_RECOVERY"
    assert payload["original_outcome"]["journey_kind"] == "MULTI_CITY"


def test_constraint_recovery_single_trip_diagnostic_contract() -> None:
    response = client.post(
        "/api/v1/trips/recovery",
        json={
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
                    "maximum_budget_inr": 24000,
                    "maximum_flight_stops": None,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": None,
                    "maximum_rooms": None,
                },
                "soft_preferences": [],
                "avoid_preferences": [],
            },
            "recovery_limit": 3,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["suggestions"]
    first = payload["suggestions"][0]
    assert first["changed_constraint"] == "maximum_budget_inr"
    assert first["affected_scope"] == "Journey-wide"
    assert first["diagnostic"]["scope"] == "JOURNEY_WIDE"
    assert first["diagnostic"]["required_value"] == 24000
    assert first["diagnostic"]["observed_value"] > 24000


def test_constraint_recovery_multi_city_leg_scope_diagnostic_contract() -> None:
    response = client.post(
        "/api/v1/trips/recovery",
        json={
            "journey_kind": "MULTI_CITY",
            "base_request": None,
            "multi_city_request": multi_city_payload(),
            "preference_profile": {
                "priority": "BALANCED",
                "hard_constraints": {
                    "maximum_budget_inr": None,
                    "maximum_flight_stops": None,
                    "maximum_hotel_nightly_price": None,
                    "minimum_hotel_rating": None,
                    "maximum_flight_duration_minutes": 150,
                    "maximum_rooms": None,
                },
                "soft_preferences": [],
                "avoid_preferences": [],
            },
            "recovery_limit": 3,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["suggestions"]
    first = payload["suggestions"][0]
    assert first["changed_constraint"] == "maximum_flight_duration_minutes"
    assert first["affected_scope"] == "Leg 2"
    assert first["diagnostic"]["scope"] == "FLIGHT_LEG"
    assert first["diagnostic"]["leg_sequence"] == 2
    assert first["diagnostic"]["required_value"] == 150
    assert first["diagnostic"]["observed_value"] > 150


def test_constraint_recovery_is_deterministic_for_identical_api_input() -> None:
    payload = {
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
                "maximum_hotel_nightly_price": 5500,
                "minimum_hotel_rating": None,
                "maximum_flight_duration_minutes": None,
                "maximum_rooms": None,
            },
            "soft_preferences": [],
            "avoid_preferences": [],
        },
        "recovery_limit": 3,
    }

    first = client.post("/api/v1/trips/recovery", json=payload)
    second = client.post("/api/v1/trips/recovery", json=payload)

    assert first.status_code == 200
    assert second.status_code == 200
    first_ids = [item["suggestion_id"] for item in first.json()["suggestions"]]
    second_ids = [item["suggestion_id"] for item in second.json()["suggestions"]]
    assert first_ids == second_ids
    assert first.json()["metadata"]["ordering_strategy"] == second.json()["metadata"]["ordering_strategy"]


def test_build39_weather_context_contract_demo_mode() -> None:
    response = client.post(
        "/api/v1/trips/weather-context",
        json={
            "destination_city": "Goa",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-39_WEATHER_CONTEXT"
    assert payload["provenance"]["data_status"] == "DEMO"
    assert payload["provenance"]["source_type"] == "demo"
    assert payload["days"]


def test_build39_weather_context_live_failure_degrades_to_demo(monkeypatch) -> None:
    from app.models.weather import WeatherProviderError

    monkeypatch.setenv("ROAMETRY_REAL_DATA_ENABLED", "true")
    monkeypatch.setenv("ROAMETRY_WEATHER_DEMO_FALLBACK_ENABLED", "true")

    def fail_fetch_weather(*args, **kwargs):
        raise WeatherProviderError("simulated timeout")

    monkeypatch.setattr(
        "app.providers.open_meteo_weather_provider.OpenMeteoWeatherProvider.fetch_weather",
        fail_fetch_weather,
    )

    response = client.post(
        "/api/v1/trips/weather-context",
        json={
            "destination_city": "Goa",
            "departure_date": "2026-12-10",
            "return_date": "2026-12-13",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["provenance"]["data_status"] == "DEMO"
    assert any("Live weather unavailable" in warning for warning in payload["warnings"])

