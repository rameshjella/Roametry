from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "roametry"}


def test_status_endpoint() -> None:
    response = client.get("/api/v1/status")

    assert response.status_code == 200
    payload = response.json()
    assert payload["build"] == "BUILD-15"
    assert payload["architecture"] == "react_frontend_plus_python_api"


def test_landing_shell() -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert "Roametry API is running" in response.text
    assert "POST /api/v1/planning/preview" in response.text
    assert "POST /api/v1/flights/search" in response.text
    assert "POST /api/v1/hotels/search" in response.text
    assert "POST /api/v1/trips/plan" in response.text
    assert "POST /api/v1/trips/plan-with-preferences" in response.text
    assert "POST /api/v1/trips/scenario" in response.text
    assert "POST /api/v1/trips/multi-city/plan" in response.text
    assert "POST /api/v1/trips/multi-city/plan-with-preferences" in response.text
    assert "POST /api/v1/trips/recovery" in response.text
