from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_planning_preview_valid_request() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "  mumbai  ",
            "start_date": "2026-10-01",
            "end_date": "2026-10-07",
            "travelers": 2,
            "budget": 45000,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["accepted"] is True
    assert payload["slice"] == "BUILD-03_FOUNDATION"
    assert payload["planning_status"] == "INTENT_VALIDATED_FOUNDATION_READY"
    assert payload["normalized_intent"]["destination"] == "Mumbai"
    assert payload["normalized_intent"]["currency"] == "INR"


def test_planning_preview_invalid_destination() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "   ",
            "start_date": "2026-10-01",
            "end_date": "2026-10-07",
            "travelers": 2,
            "budget": 45000,
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["type"] == "VALIDATION_ERROR"
    assert any(item["field"] == "destination" for item in payload["error"]["details"])


def test_planning_preview_invalid_dates() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "Delhi",
            "start_date": "2026-10-10",
            "end_date": "2026-10-05",
            "travelers": 2,
            "budget": 45000,
        },
    )

    assert response.status_code == 422
    payload = response.json()
    assert any(item["code"] == "DATE_RANGE_INVALID" for item in payload["error"]["details"])


def test_planning_preview_invalid_traveler_count() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "Delhi",
            "start_date": "2026-10-01",
            "end_date": "2026-10-05",
            "travelers": 0,
            "budget": 45000,
        },
    )

    assert response.status_code == 422


def test_planning_preview_invalid_budget() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "Delhi",
            "start_date": "2026-10-01",
            "end_date": "2026-10-05",
            "travelers": 2,
            "budget": -1,
        },
    )

    assert response.status_code == 422


def test_planning_preview_error_contract_shape() -> None:
    response = client.post(
        "/api/v1/planning/preview",
        json={
            "destination": "",
            "start_date": "2026-10-01",
            "end_date": "2026-10-05",
            "travelers": 2,
            "budget": 1000,
        },
    )

    payload = response.json()
    assert "error" in payload
    assert set(payload["error"].keys()) == {"type", "message", "details"}

