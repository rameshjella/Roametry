"""Application service for BUILD-40 real destination discovery."""

from datetime import UTC, datetime
from app.models.destinations import (
    DestinationProviderError,
    DestinationRecord,
    DestinationSearchMetadata,
    DestinationSearchProvenance,
    DestinationSearchRequest,
    DestinationSearchResponse,
    ProviderDestinationSearchRequest,
)
from app.providers.destination_provider import DestinationProvider


class DestinationDiscoveryService:
    """Validates query intent, calls provider, and normalizes destination output."""

    def __init__(
        self,
        provider: DestinationProvider,
        *,
        default_limit: int = 8,
        max_limit: int = 10,
        min_query_length: int = 2,
    ) -> None:
        self._provider = provider
        self._default_limit = max(1, default_limit)
        self._max_limit = max(1, max_limit)
        self._min_query_length = max(1, min_query_length)

    def search(self, request: DestinationSearchRequest) -> DestinationSearchResponse:
        normalized_query = " ".join(request.query.split()).strip()
        bounded_limit = min(max(1, request.limit or self._default_limit), self._max_limit)

        if len(normalized_query) < self._min_query_length:
            return DestinationSearchResponse(
                search_status="INVALID_QUERY",
                query=normalized_query,
                results=[],
                metadata=self._metadata(0, bounded_limit),
                provenance=DestinationSearchProvenance(
                    provider_id="destination_discovery",
                    provider_name="Destination discovery service",
                    source_mode="UNAVAILABLE",
                    freshness="UNAVAILABLE",
                    retrieved_at=None,
                    attribution=None,
                ),
                message=f"Enter at least {self._min_query_length} characters to search destinations.",
                warnings=[],
            )

        try:
            provider_result = self._provider.search_destinations(
                ProviderDestinationSearchRequest(query=normalized_query, limit=bounded_limit)
            )
        except DestinationProviderError as exc:
            return DestinationSearchResponse(
                search_status="UNAVAILABLE",
                query=normalized_query,
                results=[],
                metadata=self._metadata(0, bounded_limit),
                provenance=DestinationSearchProvenance(
                    provider_id=type(self._provider).__name__.lower(),
                    provider_name=type(self._provider).__name__,
                    source_mode="UNAVAILABLE",
                    freshness="UNAVAILABLE",
                    retrieved_at=None,
                    attribution="https://www.openstreetmap.org/copyright",
                ),
                message="Destination search is temporarily unavailable. Try again in a moment.",
                warnings=[str(exc)],
            )

        normalized_results = self._normalize_results(
            provider_name=provider_result.provider_name,
            records=provider_result.results,
        )

        status: "SUCCESS" | "EMPTY" = "SUCCESS" if normalized_results else "EMPTY"
        message = (
            f"Found {len(normalized_results)} destination match(es)."
            if normalized_results
            else "No destinations matched your search. Try a city, region, or country name."
        )

        return DestinationSearchResponse(
            search_status=status,
            query=normalized_query,
            results=normalized_results,
            metadata=self._metadata(len(normalized_results), bounded_limit),
            provenance=DestinationSearchProvenance(
                provider_id=provider_result.provider_id,
                provider_name=provider_result.provider_name,
                source_mode=provider_result.source_mode,
                freshness=provider_result.freshness,
                retrieved_at=provider_result.retrieved_at,
                attribution="https://www.openstreetmap.org/copyright",
            ),
            message=message,
            warnings=provider_result.warnings,
        )

    def _normalize_results(self, *, provider_name: str, records: list) -> list[DestinationRecord]:
        normalized: list[DestinationRecord] = []
        seen: set[str] = set()

        for item in records:
            unique_key = f"{provider_name}:{item.provider_id}"
            if unique_key in seen:
                continue

            seen.add(unique_key)
            normalized.append(
                DestinationRecord(
                    id=unique_key,
                    name=item.name,
                    canonical_display_name=item.display_name,
                    city_or_locality=item.city_or_locality,
                    region=item.region,
                    country=item.country,
                    latitude=item.latitude,
                    longitude=item.longitude,
                    destination_type=item.destination_type,
                    source=provider_name,
                    source_id=item.provider_id,
                )
            )

        return normalized

    def _metadata(self, result_count: int, result_limit: int) -> DestinationSearchMetadata:
        return DestinationSearchMetadata(
            result_count=result_count,
            result_limit=result_limit,
            ordering_strategy=["provider_relevance_order", "provider_id_stable_dedup"],
            deduplication_strategy=["provider_name_plus_provider_id"],
            generated_at=datetime.now(UTC),
        )

