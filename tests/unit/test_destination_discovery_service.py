from datetime import UTC, datetime

from app.application.destination_discovery_service import DestinationDiscoveryService
from app.models.destinations import (
    DestinationSearchRequest,
    ProviderDestinationRecord,
    ProviderDestinationSearchRequest,
    ProviderDestinationSearchResult,
)
from app.providers.destination_provider import DestinationProvider


class StubDestinationProvider(DestinationProvider):
    def __init__(self, result: ProviderDestinationSearchResult) -> None:
        self._result = result

    def search_destinations(
        self, request: ProviderDestinationSearchRequest
    ) -> ProviderDestinationSearchResult:
        _ = request
        return self._result


def test_destination_discovery_normalizes_and_deduplicates() -> None:
    provider = StubDestinationProvider(
        ProviderDestinationSearchResult(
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
                ),
                ProviderDestinationRecord(
                    provider_id="1001",
                    display_name="Goa, India",
                    name="Goa",
                ),
            ],
        )
    )

    service = DestinationDiscoveryService(provider)
    response = service.search(DestinationSearchRequest(query="Goa", limit=8))

    assert response.search_status == "SUCCESS"
    assert len(response.results) == 1
    assert response.results[0].name == "Goa"
    assert response.provenance.provider_id == "nominatim"


def test_destination_discovery_handles_empty_result() -> None:
    provider = StubDestinationProvider(
        ProviderDestinationSearchResult(
            source_mode="LIVE",
            provider_id="nominatim",
            provider_name="OpenStreetMap Nominatim",
            retrieved_at=datetime(2026, 8, 26, tzinfo=UTC),
            freshness="RETRIEVED",
            results=[],
        )
    )

    service = DestinationDiscoveryService(provider)
    response = service.search(DestinationSearchRequest(query="Atlantis", limit=8))

    assert response.search_status == "EMPTY"
    assert response.results == []


def test_destination_discovery_rejects_short_query_without_provider_call() -> None:
    provider = StubDestinationProvider(
        ProviderDestinationSearchResult(
            source_mode="LIVE",
            provider_id="nominatim",
            provider_name="OpenStreetMap Nominatim",
            results=[],
        )
    )

    service = DestinationDiscoveryService(provider, min_query_length=2)
    response = service.search(DestinationSearchRequest(query="A", limit=8))

    assert response.search_status == "INVALID_QUERY"
    assert "at least 2" in response.message

