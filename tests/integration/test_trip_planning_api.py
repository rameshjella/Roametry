from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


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


