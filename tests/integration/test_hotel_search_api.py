from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_hotel_search_valid_request() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-05_HOTEL_DISCOVERY"
    assert payload["request"]["destination"] == "Goa"
    assert payload["source"]["source_mode"] == "DEMO"
    assert payload["metadata"]["result_count"] == len(payload["results"])


def test_hotel_search_missing_destination() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 422
    assert response.json()["error"]["type"] == "VALIDATION_ERROR"


def test_hotel_search_checkout_before_checkin() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-13",
            "check_out_date": "2026-11-10",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert any(item["code"] == "CHECKOUT_BEFORE_CHECKIN" for item in payload["error"]["details"])


def test_hotel_search_zero_night_rejected() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-10",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert any(item["code"] == "ZERO_NIGHT_STAY" for item in payload["error"]["details"])


def test_hotel_search_invalid_guest_count() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 0,
            "rooms": 1,
        },
    )

    assert response.status_code == 422


def test_hotel_search_invalid_room_count() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 0,
        },
    )

    assert response.status_code == 422


def test_hotel_search_invalid_date_format() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-40",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 422
    assert response.json()["error"]["type"] == "VALIDATION_ERROR"


def test_hotel_search_empty_result_behavior() -> None:
    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "ZZZ",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["results"] == []
    assert payload["warnings"]
    assert payload["source"]["source_mode"] == "DEMO"


def test_hotel_search_unavailable_provider_message(monkeypatch) -> None:
    from app.providers.unavailable_hotel_provider import UnavailableHotelProvider

    monkeypatch.setattr(
        "app.api.v1.hotels.build_hotel_provider",
        lambda _settings: UnavailableHotelProvider(
            "Live hotel provider is not configured for this environment."
        ),
    )

    response = client.post(
        "/api/v1/hotels/search",
        json={
            "destination": "Goa",
            "check_in_date": "2026-11-10",
            "check_out_date": "2026-11-13",
            "guests": 2,
            "rooms": 1,
        },
    )

    assert response.status_code == 502
    payload = response.json()
    assert payload["error"]["type"] == "PROVIDER_ERROR"
    assert "not configured" in payload["error"]["message"].lower()


