from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_flight_search_valid_round_trip() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "BLR",
            "destination": "DEL",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 2,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-04_FLIGHT_DISCOVERY"
    assert payload["request"]["origin"] == "BLR"
    assert payload["metadata"]["result_count"] == len(payload["results"])
    assert payload["source"]["source_mode"] == "DEMO"


def test_flight_search_missing_origin() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "",
            "destination": "DEL",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["type"] == "VALIDATION_ERROR"


def test_flight_search_same_origin_destination() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "DEL",
            "destination": "DEL",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert any(item["code"] == "ROUTE_INVALID" for item in payload["error"]["details"])


def test_flight_search_invalid_return_date() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "DEL",
            "destination": "BLR",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-09",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert any(
        item["code"] == "RETURN_DATE_INVALID" for item in payload["error"]["details"]
    )


def test_flight_search_invalid_departure_date_format() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "DEL",
            "destination": "BLR",
            "departure_date": "2026-14-10",
            "return_date": "2026-10-14",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["type"] == "VALIDATION_ERROR"


def test_flight_search_invalid_traveler_count() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "DEL",
            "destination": "BLR",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 0,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 422


def test_flight_search_empty_result_behavior() -> None:
    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "ZZZ",
            "destination": "DEL",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["results"] == []
    assert payload["source"]["source_mode"] == "DEMO"
    assert payload["warnings"]


def test_flight_search_unavailable_provider_message(monkeypatch) -> None:
    from app.providers.unavailable_flight_provider import UnavailableFlightProvider

    monkeypatch.setattr(
        "app.api.v1.flights.build_flight_provider",
        lambda _settings: UnavailableFlightProvider(
            "Live flight provider is not configured for this environment."
        ),
    )

    response = client.post(
        "/api/v1/flights/search",
        json={
            "origin": "BLR",
            "destination": "DEL",
            "departure_date": "2026-10-10",
            "return_date": "2026-10-14",
            "travelers": 1,
            "trip_type": "ROUND_TRIP",
        },
    )

    assert response.status_code == 502
    payload = response.json()
    assert payload["error"]["type"] == "PROVIDER_ERROR"
    assert "not configured" in payload["error"]["message"].lower()


