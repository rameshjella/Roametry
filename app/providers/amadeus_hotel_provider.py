"""Amadeus sandbox-backed hotel provider for BUILD-43."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from threading import Lock

from app.models.hotels import (
    HotelProviderError,
    ProviderHotelRecord,
    ProviderHotelSearchRequest,
    ProviderHotelSearchResult,
)
from app.providers.amadeus_client import AmadeusClient, AmadeusClientError
from app.providers.hotel_provider import HotelProvider

_CITY_CODE_HINTS: dict[str, str] = {
    "goa": "GOI",
    "delhi": "DEL",
    "mumbai": "BOM",
    "bengaluru": "BLR",
    "bangalore": "BLR",
    "hyderabad": "HYD",
    "chennai": "MAA",
    "kolkata": "CCU",
    "pune": "PNQ",
    "jaipur": "JAI",
    "paris": "PAR",
    "london": "LON",
    "new york": "NYC",
    "tokyo": "TYO",
}


class AmadeusHotelProvider(HotelProvider):
    provider_id = "amadeus_sandbox_hotels"
    provider_name = "Amadeus Self-Service Sandbox"

    _cache_lock = Lock()
    _cache: dict[str, tuple[datetime, ProviderHotelSearchResult]] = {}

    def __init__(
        self,
        *,
        base_url: str,
        client_id: str,
        client_secret: str,
        timeout_seconds: float,
        cache_ttl_seconds: int,
        cache_max_entries: int,
    ) -> None:
        self._client = AmadeusClient(
            base_url=base_url,
            client_id=client_id,
            client_secret=client_secret,
            timeout_seconds=timeout_seconds,
        )
        self._cache_ttl_seconds = max(0, cache_ttl_seconds)
        self._cache_max_entries = max(1, cache_max_entries)

    def search_hotels(self, request: ProviderHotelSearchRequest) -> ProviderHotelSearchResult:
        city_code = _resolve_city_code(request.destination)
        if city_code is None:
            return ProviderHotelSearchResult(
                source_mode="SANDBOX",
                provider_id=self.provider_id,
                provider_name=self.provider_name,
                retrieved_at=datetime.now(UTC),
                options=[],
                warnings=[
                    "Amadeus sandbox city code is unavailable for this destination.",
                ],
            )

        key = self._cache_key(request, city_code)
        cached = self._get_cached(key)
        if cached is not None:
            return cached

        params = {
            "cityCode": city_code,
            "checkInDate": request.check_in_date.isoformat(),
            "checkOutDate": request.check_out_date.isoformat(),
            "adults": str(request.guests),
            "roomQuantity": str(request.rooms),
            "currency": "INR",
            "bestRateOnly": "true",
        }

        try:
            payload = self._client.get_json("/v3/shopping/hotel-offers", params)
        except AmadeusClientError as exc:
            raise HotelProviderError(str(exc)) from exc

        data = payload.get("data")
        if not isinstance(data, list):
            raise HotelProviderError("Amadeus sandbox returned an unsupported hotel payload.")

        options: list[ProviderHotelRecord] = []
        for item in data:
            parsed = _parse_hotel_offer(item)
            if parsed is not None:
                options.append(parsed)

        result = ProviderHotelSearchResult(
            source_mode="SANDBOX",
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            retrieved_at=datetime.now(UTC),
            options=options,
            warnings=[
                "Sandbox/test data source: Amadeus Self-Service test environment.",
            ],
        )
        self._set_cached(key, result)
        return result

    def _cache_key(self, request: ProviderHotelSearchRequest, city_code: str) -> str:
        return (
            f"{city_code}|{request.check_in_date.isoformat()}|{request.check_out_date.isoformat()}|"
            f"{request.guests}|{request.rooms}"
        )

    def _get_cached(self, key: str) -> ProviderHotelSearchResult | None:
        if self._cache_ttl_seconds <= 0:
            return None
        with self._cache_lock:
            cached = self._cache.get(key)
            if cached is None:
                return None
            expires_at, result = cached
            if datetime.now(UTC) >= expires_at:
                self._cache.pop(key, None)
                return None
            copy = result.model_copy(deep=True)
            copy.warnings = [*copy.warnings, "Result served from short-lived cache."]
            return copy

    def _set_cached(self, key: str, result: ProviderHotelSearchResult) -> None:
        if self._cache_ttl_seconds <= 0:
            return
        with self._cache_lock:
            while len(self._cache) >= self._cache_max_entries:
                oldest = next(iter(self._cache.keys()))
                self._cache.pop(oldest, None)
            self._cache[key] = (
                datetime.now(UTC) + timedelta(seconds=self._cache_ttl_seconds),
                result.model_copy(deep=True),
            )


def _resolve_city_code(destination: str) -> str | None:
    normalized = " ".join(destination.split()).strip().lower()
    if not normalized:
        return None
    hinted = _CITY_CODE_HINTS.get(normalized)
    if hinted:
        return hinted
    if len(normalized) == 3 and normalized.isalpha():
        return normalized.upper()
    return None


def _parse_hotel_offer(raw: object) -> ProviderHotelRecord | None:
    if not isinstance(raw, dict):
        return None

    hotel = raw.get("hotel")
    offers = raw.get("offers")
    if not isinstance(hotel, dict) or not isinstance(offers, list) or not offers:
        return None

    first_offer = offers[0]
    if not isinstance(first_offer, dict):
        return None

    hotel_id = _str(hotel.get("hotelId"))
    name = _str(hotel.get("name"))
    if not hotel_id or not name:
        return None

    price = first_offer.get("price")
    if not isinstance(price, dict):
        return None

    amount = _float(price.get("total"))
    if amount is None:
        amount = _float(price.get("base"))
    if amount is None:
        return None

    currency = _str(price.get("currency")) or "INR"
    room = first_offer.get("room") if isinstance(first_offer.get("room"), dict) else {}
    room_type = "Not provided by source"
    if isinstance(room, dict):
        type_estimated = room.get("typeEstimated")
        if isinstance(type_estimated, dict):
            room_type = _str(type_estimated.get("category")) or room_type

    amenities_raw = hotel.get("amenities")
    amenities = [item for item in amenities_raw if isinstance(item, str)] if isinstance(amenities_raw, list) else []

    rating = _float(hotel.get("rating"))
    latitude = _float(hotel.get("latitude"))
    longitude = _float(hotel.get("longitude"))
    cancellation_summary = _cancellation(first_offer)
    distance_from_center = _float(hotel.get("hotelDistance"))

    address = hotel.get("address") if isinstance(hotel.get("address"), dict) else {}
    city_name = _str(address.get("cityName")) if isinstance(address, dict) else None

    source_url = None
    if latitude is not None and longitude is not None:
        source_url = f"https://www.openstreetmap.org/?mlat={latitude}&mlon={longitude}"

    payload: dict[str, object] = {
        "provider_option_id": f"AMADEUS-{hotel_id}",
        "property_name": name,
        "category": _str(hotel.get("hotelDistance")) or "Hotel",
        "demo_rating": rating if rating is not None else 0.0,
        "room_type": room_type,
        "area": city_name or "Area not provided",
        "max_guests_per_room": 2,
        "amenities": amenities,
        "base_nightly_rate": amount,
        "long_stay_discount_pct": 0.0,
        "currency": currency,
        "cancellation_summary": cancellation_summary,
        "source_url": source_url,
    }
    if distance_from_center is not None:
        payload["distance_from_center_km"] = distance_from_center

    return ProviderHotelRecord(
        **payload,
    )


def _cancellation(offer: dict[str, object]) -> str | None:
    policies = offer.get("policies")
    if not isinstance(policies, dict):
        return None
    cancellation = policies.get("cancellation")
    if not isinstance(cancellation, dict):
        return None
    text = _str(cancellation.get("description"))
    if text:
        return text
    return _str(cancellation.get("type"))


def _str(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _float(value: object) -> float | None:
    if value is None:
        return None
    try:
        return float(str(value))
    except (TypeError, ValueError):
        return None

