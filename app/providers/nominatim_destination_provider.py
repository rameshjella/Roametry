"""Nominatim provider adapter for BUILD-40 destination discovery."""

from datetime import UTC, datetime, timedelta
import json
from threading import Lock
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.models.destinations import (
    DestinationProviderError,
    ProviderDestinationRecord,
    ProviderDestinationSearchRequest,
    ProviderDestinationSearchResult,
)
from app.providers.destination_provider import DestinationProvider


class NominatimDestinationProvider(DestinationProvider):
    provider_id = "nominatim"
    provider_name = "OpenStreetMap Nominatim"

    _cache_lock = Lock()
    _cache: dict[str, tuple[datetime, ProviderDestinationSearchResult]] = {}

    def __init__(
        self,
        *,
        base_url: str = "https://nominatim.openstreetmap.org/search",
        timeout_seconds: float = 5.0,
        cache_ttl_seconds: int = 300,
        cache_max_entries: int = 128,
        user_agent: str = "Roametry-BUILD-40/1.0 (local)",
    ) -> None:
        self._base_url = base_url
        self._timeout_seconds = timeout_seconds
        self._cache_ttl_seconds = max(0, cache_ttl_seconds)
        self._cache_max_entries = max(1, cache_max_entries)
        self._user_agent = user_agent.strip() or "Roametry-BUILD-40/1.0 (local)"

    def search_destinations(
        self, request: ProviderDestinationSearchRequest
    ) -> ProviderDestinationSearchResult:
        key = self._cache_key(request)
        cached = self._get_cached(key)
        if cached is not None:
            return cached.model_copy(deep=True)

        query = urlencode(
            {
                "q": request.query,
                "format": "jsonv2",
                "addressdetails": 1,
                "limit": request.limit,
            }
        )
        url = f"{self._base_url}?{query}"
        payload = self._http_get_json(url)

        if not isinstance(payload, list):
            raise DestinationProviderError(
                "Destination provider returned an unsupported response shape."
            )

        records: list[ProviderDestinationRecord] = []
        for raw in payload:
            if not isinstance(raw, dict):
                continue

            display_name = _to_str(raw.get("display_name"))
            place_id = _to_str(raw.get("place_id"))
            if not display_name or not place_id:
                continue

            address = raw.get("address") if isinstance(raw.get("address"), dict) else {}
            if not isinstance(address, dict):
                address = {}

            name = (
                _to_str(raw.get("name"))
                or _to_str(address.get("city"))
                or _to_str(address.get("town"))
                or _to_str(address.get("village"))
                or display_name.split(",")[0].strip()
            )

            records.append(
                ProviderDestinationRecord(
                    provider_id=place_id,
                    display_name=display_name,
                    name=name,
                    latitude=_to_float_or_none(raw.get("lat")),
                    longitude=_to_float_or_none(raw.get("lon")),
                    destination_type=_to_str(raw.get("type")) or _to_str(raw.get("addresstype")),
                    country=_to_str(address.get("country")),
                    region=_to_str(address.get("state"))
                    or _to_str(address.get("region"))
                    or _to_str(address.get("county")),
                    city_or_locality=_to_str(address.get("city"))
                    or _to_str(address.get("town"))
                    or _to_str(address.get("village"))
                    or _to_str(address.get("municipality")),
                )
            )

        result = ProviderDestinationSearchResult(
            source_mode="LIVE",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            retrieved_at=datetime.now(UTC),
            freshness="RETRIEVED",
            results=records,
            warnings=[],
        )
        self._set_cached(key, result)
        return result

    def _http_get_json(self, url: str) -> list[dict] | dict:
        request = Request(
            url,
            headers={
                "User-Agent": self._user_agent,
                "Accept": "application/json",
            },
            method="GET",
        )
        try:
            with urlopen(request, timeout=self._timeout_seconds) as response:
                content = response.read().decode("utf-8")
        except HTTPError as exc:
            if exc.code == 429:
                raise DestinationProviderError(
                    "Destination search is rate-limited right now. Please try again shortly."
                ) from exc
            if 400 <= exc.code < 500:
                raise DestinationProviderError(
                    "Destination search request was rejected by the provider."
                ) from exc
            raise DestinationProviderError(
                "Destination search provider is temporarily unavailable."
            ) from exc
        except URLError as exc:
            raise DestinationProviderError(
                "Destination search provider is temporarily unreachable."
            ) from exc
        except TimeoutError as exc:
            raise DestinationProviderError(
                "Destination search timed out. Please try again."
            ) from exc

        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            raise DestinationProviderError(
                "Destination provider returned malformed data."
            ) from exc

    def _cache_key(self, request: ProviderDestinationSearchRequest) -> str:
        return f"{request.query.strip().lower()}|{request.limit}"

    def _get_cached(self, key: str) -> ProviderDestinationSearchResult | None:
        if self._cache_ttl_seconds <= 0:
            return None

        with self._cache_lock:
            cached = self._cache.get(key)
            if not cached:
                return None
            expires_at, result = cached
            if datetime.now(UTC) >= expires_at:
                self._cache.pop(key, None)
                return None
            cached_copy = result.model_copy(deep=True)
            cached_copy.freshness = "CACHED"
            return cached_copy

    def _set_cached(self, key: str, result: ProviderDestinationSearchResult) -> None:
        if self._cache_ttl_seconds <= 0:
            return

        with self._cache_lock:
            while len(self._cache) >= self._cache_max_entries:
                oldest_key = next(iter(self._cache.keys()))
                self._cache.pop(oldest_key, None)
            self._cache[key] = (
                datetime.now(UTC) + timedelta(seconds=self._cache_ttl_seconds),
                result.model_copy(deep=True),
            )


def _to_str(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _to_float_or_none(value: object) -> float | None:
    if value is None:
        return None
    try:
        return float(str(value))
    except (TypeError, ValueError):
        return None
