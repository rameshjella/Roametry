"""Application service for BUILD-41 destination activity context."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from math import asin, cos, radians, sin, sqrt
from threading import Lock

from app.models.destinations import (
    DestinationActivityMetadata,
    DestinationActivityRecord,
    DestinationActivityResponse,
    DestinationProviderError,
    DestinationSearchProvenance,
    ProviderDestinationActivityRequest,
    ProviderDestinationSearchRequest,
)
from app.providers.destination_provider import DestinationProvider


_INTEREST_KEYWORDS: dict[str, tuple[str, ...]] = {
    "culture": ("museum", "historic site", "monument"),
    "nature": ("park", "garden", "beach"),
    "food": ("food market", "local market", "restaurant"),
    "art": ("art gallery", "museum", "architecture"),
    "family": ("zoo", "aquarium", "park"),
}

_DEFAULT_KEYWORDS: tuple[str, ...] = (
    "landmark",
    "museum",
    "park",
)


class DestinationActivityService:
    """Builds destination activity context from real provider search data."""

    _cache_lock = Lock()
    _cache: dict[str, tuple[datetime, DestinationActivityResponse]] = {}

    def __init__(
        self,
        provider: DestinationProvider,
        *,
        timeout_keywords_per_request: int = 3,
        cache_ttl_seconds: int = 300,
        cache_max_entries: int = 64,
    ) -> None:
        self._provider = provider
        self._timeout_keywords_per_request = max(1, timeout_keywords_per_request)
        self._cache_ttl_seconds = max(0, cache_ttl_seconds)
        self._cache_max_entries = max(1, cache_max_entries)

    def search(self, request: ProviderDestinationActivityRequest) -> DestinationActivityResponse:
        destination_query = " ".join(request.destination_query.split()).strip()
        if len(destination_query) < 2:
            return DestinationActivityResponse(
                status="INVALID_QUERY",
                destination_query=destination_query,
                activity_results=[],
                metadata=self._metadata(0, request.limit),
                provenance=DestinationSearchProvenance(
                    provider_id="destination_activity_service",
                    provider_name="Destination activity service",
                    source_mode="UNAVAILABLE",
                    freshness="UNAVAILABLE",
                    retrieved_at=None,
                    attribution="https://www.openstreetmap.org/copyright",
                ),
                message="Enter at least 2 characters to load destination activities.",
                warnings=[],
            )

        key = self._cache_key(request)
        cached = self._get_cached(key)
        if cached is not None:
            return cached

        keywords = self._resolve_keywords(request.interest_tags)
        per_keyword_limit = max(4, min(10, request.limit // max(1, len(keywords))))

        all_records: list[DestinationActivityRecord] = []
        warnings: list[str] = []
        provider_name = type(self._provider).__name__
        provider_id = type(self._provider).__name__.lower()
        source_mode: str = "UNAVAILABLE"
        freshness: str = "UNKNOWN"
        retrieved_at = None

        for keyword in keywords:
            query = f"{keyword} {destination_query}".strip()
            try:
                provider_result = self._provider.search_destinations(
                    ProviderDestinationSearchRequest(query=query, limit=per_keyword_limit)
                )
            except DestinationProviderError as exc:
                warnings.append(str(exc))
                continue

            provider_name = provider_result.provider_name
            provider_id = provider_result.provider_id
            source_mode = provider_result.source_mode
            freshness = provider_result.freshness
            retrieved_at = provider_result.retrieved_at
            warnings.extend(provider_result.warnings)

            for item in provider_result.results:
                category = _normalize_category(item.destination_type)
                distance = _distance_km(
                    request.latitude,
                    request.longitude,
                    item.latitude,
                    item.longitude,
                )
                all_records.append(
                    DestinationActivityRecord(
                        id=f"{provider_name}:{item.provider_id}",
                        name=item.name,
                        canonical_display_name=item.display_name,
                        category=category,
                        city_or_locality=item.city_or_locality,
                        region=item.region,
                        country=item.country,
                        latitude=item.latitude,
                        longitude=item.longitude,
                        distance_from_center_km=distance,
                        source=provider_name,
                        source_id=item.provider_id,
                        source_url=_source_url(item.provider_id),
                    )
                )

        deduped = _dedupe_records(all_records)
        deduped.sort(
            key=lambda item: (
                item.distance_from_center_km is None,
                item.distance_from_center_km if item.distance_from_center_km is not None else 0.0,
                item.category,
                item.name.lower(),
                item.source_id,
            )
        )
        limited = deduped[: request.limit]

        if limited:
            status: str = "SUCCESS" if not warnings else "PARTIAL_SUCCESS"
            message = (
                f"Loaded {len(limited)} activity idea(s) for {destination_query}."
                if not warnings
                else f"Loaded {len(limited)} activity idea(s) with partial provider warnings."
            )
        elif warnings:
            status = "UNAVAILABLE"
            message = "Destination activity lookup is temporarily unavailable."
        else:
            status = "EMPTY"
            message = "No destination activity matches were found from the current source."

        response = DestinationActivityResponse(
            status=status,
            destination_query=destination_query,
            activity_results=limited,
            metadata=self._metadata(len(limited), request.limit),
            provenance=DestinationSearchProvenance(
                provider_id=provider_id,
                provider_name=provider_name,
                source_mode=source_mode,  # type: ignore[arg-type]
                freshness=freshness,  # type: ignore[arg-type]
                retrieved_at=retrieved_at,
                attribution="https://www.openstreetmap.org/copyright",
            ),
            message=message,
            warnings=_unique(warnings),
        )
        self._set_cached(key, response)
        return response

    def _resolve_keywords(self, tags: list[str]) -> list[str]:
        normalized_tags = [item.strip().lower() for item in tags if item.strip()]
        keywords: list[str] = []

        for tag in normalized_tags:
            keywords.extend(_INTEREST_KEYWORDS.get(tag, (tag,)))
            if len(keywords) >= self._timeout_keywords_per_request:
                break

        if not keywords:
            keywords.extend(_DEFAULT_KEYWORDS)

        unique_keywords = []
        seen: set[str] = set()
        for keyword in keywords:
            key = keyword.strip().lower()
            if not key or key in seen:
                continue
            seen.add(key)
            unique_keywords.append(keyword)
            if len(unique_keywords) >= self._timeout_keywords_per_request:
                break
        return unique_keywords

    def _metadata(self, result_count: int, result_limit: int) -> DestinationActivityMetadata:
        return DestinationActivityMetadata(
            result_count=result_count,
            result_limit=result_limit,
            ordering_strategy=[
                "distance_from_center_asc_when_available",
                "category_asc",
                "name_asc",
                "source_id_asc",
            ],
            generated_at=datetime.now(UTC),
        )

    def _cache_key(self, request: ProviderDestinationActivityRequest) -> str:
        tags = ",".join(sorted(item.strip().lower() for item in request.interest_tags if item.strip()))
        return (
            f"{request.destination_query.strip().lower()}|{request.latitude}|{request.longitude}|"
            f"{tags}|{request.limit}"
        )

    def _get_cached(self, key: str) -> DestinationActivityResponse | None:
        if self._cache_ttl_seconds <= 0:
            return None

        with self._cache_lock:
            cached = self._cache.get(key)
            if not cached:
                return None
            expires_at, response = cached
            if datetime.now(UTC) >= expires_at:
                self._cache.pop(key, None)
                return None
            copy = response.model_copy(deep=True)
            copy.provenance.freshness = "CACHED"
            return copy

    def _set_cached(self, key: str, response: DestinationActivityResponse) -> None:
        if self._cache_ttl_seconds <= 0:
            return

        with self._cache_lock:
            while len(self._cache) >= self._cache_max_entries:
                oldest_key = next(iter(self._cache.keys()))
                self._cache.pop(oldest_key, None)
            self._cache[key] = (
                datetime.now(UTC) + timedelta(seconds=self._cache_ttl_seconds),
                response.model_copy(deep=True),
            )


def _normalize_category(raw: str | None) -> str:
    value = (raw or "").strip().lower()
    if not value:
        return "general"
    if "museum" in value or "monument" in value or "historic" in value:
        return "culture"
    if "park" in value or "beach" in value or "garden" in value or "nature" in value:
        return "nature"
    if "restaurant" in value or "food" in value or "market" in value:
        return "food"
    return value


def _source_url(source_id: str) -> str | None:
    if not source_id.strip():
        return None
    return f"https://nominatim.openstreetmap.org/ui/details.html?place_id={source_id}"


def _dedupe_records(records: list[DestinationActivityRecord]) -> list[DestinationActivityRecord]:
    deduped: list[DestinationActivityRecord] = []
    seen: set[str] = set()
    for item in records:
        if item.id in seen:
            continue
        seen.add(item.id)
        deduped.append(item)
    return deduped


def _distance_km(
    lat1: float | None,
    lon1: float | None,
    lat2: float | None,
    lon2: float | None,
) -> float | None:
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return None

    earth_radius_km = 6371.0
    d_lat = radians(lat2 - lat1)
    d_lon = radians(lon2 - lon1)
    a = (
        sin(d_lat / 2) ** 2
        + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2
    )
    c = 2 * asin(sqrt(a))
    return round(earth_radius_km * c, 2)


def _unique(lines: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for line in lines:
        trimmed = line.strip()
        if not trimmed or trimmed in seen:
            continue
        seen.add(trimmed)
        result.append(trimmed)
    return result

