from datetime import UTC, datetime

from app.application.destination_activity_service import DestinationActivityService
from app.models.destinations import (
    ProviderDestinationActivityRequest,
    ProviderDestinationRecord,
    ProviderDestinationSearchRequest,
    ProviderDestinationSearchResult,
)
from app.providers.destination_provider import DestinationProvider


class StubDestinationProvider(DestinationProvider):
    def __init__(self) -> None:
        self.calls: list[ProviderDestinationSearchRequest] = []

    def search_destinations(
        self, request: ProviderDestinationSearchRequest
    ) -> ProviderDestinationSearchResult:
        self.calls.append(request)
        return ProviderDestinationSearchResult(
            source_mode="LIVE",
            provider_id="nominatim",
            provider_name="OpenStreetMap Nominatim",
            retrieved_at=datetime(2026, 8, 26, tzinfo=UTC),
            freshness="RETRIEVED",
            results=[
                ProviderDestinationRecord(
                    provider_id=f"{request.query}-1",
                    display_name=f"{request.query}, Goa, India",
                    name=f"{request.query} Place",
                    latitude=15.5,
                    longitude=73.8,
                    destination_type="museum" if "museum" in request.query else "park",
                    country="India",
                    region="Goa",
                    city_or_locality="Goa",
                )
            ],
        )


def test_destination_activity_service_returns_real_activity_context() -> None:
    provider = StubDestinationProvider()
    service = DestinationActivityService(provider, timeout_keywords_per_request=2)

    response = service.search(
        ProviderDestinationActivityRequest(
            destination_query="Goa",
            latitude=15.3,
            longitude=74.08,
            interest_tags=["culture", "nature"],
            limit=8,
        )
    )

    assert response.status == "SUCCESS"
    assert len(response.activity_results) >= 1
    assert response.activity_results[0].source == "OpenStreetMap Nominatim"
    assert response.activity_results[0].distance_from_center_km is not None
    assert provider.calls


def test_destination_activity_service_handles_invalid_query() -> None:
    provider = StubDestinationProvider()
    service = DestinationActivityService(provider)

    response = service.search(
        ProviderDestinationActivityRequest(destination_query="A", limit=8)
    )

    assert response.status == "INVALID_QUERY"
    assert response.activity_results == []

