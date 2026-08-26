from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_destination_search_success_contract(monkeypatch) -> None:
    from datetime import UTC, datetime

    from app.models.destinations import (
        ProviderDestinationRecord,
        ProviderDestinationSearchResult,
    )

    def fake_search_destinations(self, request):
        _ = request
        return ProviderDestinationSearchResult(
            source_mode="LIVE",
            provider_id="nominatim",
            provider_name="OpenStreetMap Nominatim",
            retrieved_at=datetime(2026, 8, 26, tzinfo=UTC),
            freshness="RETRIEVED",
            results=[
                ProviderDestinationRecord(
                    provider_id="1001",
                    display_name="Goa, India",
                    name="Goa",
                    latitude=15.3004,
                    longitude=74.0855,
                    destination_type="administrative",
                    country="India",
                    region="Goa",
                    city_or_locality="Goa",
                )
            ],
            warnings=[],
        )

    monkeypatch.setattr(
        "app.providers.nominatim_destination_provider.NominatimDestinationProvider.search_destinations",
        fake_search_destinations,
    )

    response = client.post(
        "/api/v1/destinations/search",
        json={"query": "Goa", "limit": 5},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["slice"] == "BUILD-40_DESTINATION_DISCOVERY"
    assert payload["search_status"] == "SUCCESS"
    assert payload["results"]
    assert payload["provenance"]["provider_id"] == "nominatim"


def test_destination_search_invalid_query_contract() -> None:
    response = client.post(
        "/api/v1/destinations/search",
        json={"query": "a", "limit": 5},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["search_status"] == "INVALID_QUERY"


def test_destination_search_provider_failure_returns_unavailable(monkeypatch) -> None:
    from app.models.destinations import DestinationProviderError

    def fail_search(self, request):
        _ = request
        raise DestinationProviderError("provider down")

    monkeypatch.setattr(
        "app.providers.nominatim_destination_provider.NominatimDestinationProvider.search_destinations",
        fail_search,
    )

    response = client.post(
        "/api/v1/destinations/search",
        json={"query": "Goa", "limit": 5},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["search_status"] == "UNAVAILABLE"
    assert payload["results"] == []


