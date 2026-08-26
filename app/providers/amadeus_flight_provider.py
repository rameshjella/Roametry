"""Amadeus sandbox-backed flight provider for BUILD-43."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from threading import Lock

from app.models.flights import (
    FlightProviderError,
    ProviderFlightRecord,
    ProviderFlightSearchRequest,
    ProviderFlightSegment,
    ProviderSearchResult,
)
from app.providers.amadeus_client import AmadeusClient, AmadeusClientError
from app.providers.flight_provider import FlightProvider


class AmadeusFlightProvider(FlightProvider):
    provider_id = "amadeus_sandbox_flights"
    provider_name = "Amadeus Self-Service Sandbox"

    _cache_lock = Lock()
    _cache: dict[str, tuple[datetime, ProviderSearchResult]] = {}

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

    def search_flights(self, request: ProviderFlightSearchRequest) -> ProviderSearchResult:
        key = self._cache_key(request)
        cached = self._get_cached(key)
        if cached is not None:
            return cached

        params = {
            "originLocationCode": request.origin,
            "destinationLocationCode": request.destination,
            "departureDate": request.departure_date.isoformat(),
            "adults": str(request.travelers),
            "max": "20",
            "currencyCode": "INR",
        }
        if request.trip_type == "ROUND_TRIP" and request.return_date is not None:
            params["returnDate"] = request.return_date.isoformat()

        try:
            payload = self._client.get_json("/v2/shopping/flight-offers", params)
        except AmadeusClientError as exc:
            raise FlightProviderError(str(exc)) from exc

        data = payload.get("data")
        if not isinstance(data, list):
            raise FlightProviderError("Amadeus sandbox returned an unsupported flight payload.")

        options: list[ProviderFlightRecord] = []
        for item in data:
            parsed = _parse_offer(item)
            if parsed is not None:
                options.append(parsed)

        result = ProviderSearchResult(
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

    def _cache_key(self, request: ProviderFlightSearchRequest) -> str:
        return (
            f"{request.origin}|{request.destination}|{request.departure_date.isoformat()}|"
            f"{request.return_date.isoformat() if request.return_date else ''}|"
            f"{request.travelers}|{request.trip_type}"
        )

    def _get_cached(self, key: str) -> ProviderSearchResult | None:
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

    def _set_cached(self, key: str, result: ProviderSearchResult) -> None:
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


def _parse_offer(raw: object) -> ProviderFlightRecord | None:
    if not isinstance(raw, dict):
        return None

    offer_id = _str(raw.get("id"))
    itineraries = raw.get("itineraries")
    price = raw.get("price")
    validating = raw.get("validatingAirlineCodes")

    if not offer_id or not isinstance(itineraries, list) or not isinstance(price, dict):
        return None

    provider_segments: list[ProviderFlightSegment] = []
    leg_index = 0
    for itinerary in itineraries:
        if not isinstance(itinerary, dict):
            continue
        segments = itinerary.get("segments")
        if not isinstance(segments, list) or not segments:
            continue

        for segment_index, segment in enumerate(segments):
            if not isinstance(segment, dict):
                continue
            departure = segment.get("departure")
            arrival = segment.get("arrival")
            if not isinstance(departure, dict) or not isinstance(arrival, dict):
                continue

            dep_code = _str(departure.get("iataCode"))
            arr_code = _str(arrival.get("iataCode"))
            dep_at = _datetime(departure.get("at"))
            arr_at = _datetime(arrival.get("at"))
            if not dep_code or not arr_code or dep_at is None or arr_at is None:
                continue

            duration_minutes = max(1, int((arr_at - dep_at).total_seconds() // 60))
            provider_segments.append(
                ProviderFlightSegment(
                    segment_id=f"{offer_id}-{leg_index + 1}-{segment_index + 1}",
                    origin_code=dep_code,
                    destination_code=arr_code,
                    departure_time=dep_at,
                    arrival_time=arr_at,
                    duration_minutes=duration_minutes,
                    stops=0,
                )
            )
        leg_index += 1

    if not provider_segments:
        return None

    airline_code = ""
    if isinstance(validating, list) and validating:
        airline_code = _str(validating[0]) or ""
    if not airline_code:
        airline_code = _str(raw.get("source")) or "UNK"

    airline_name = f"Carrier {airline_code}"
    flight_number = _flight_number(raw, airline_code)
    amount = _float(price.get("grandTotal"))
    if amount is None:
        amount = _float(price.get("total"))
    if amount is None:
        return None

    cabin = _cabin(raw)

    return ProviderFlightRecord(
        provider_option_id=f"AMADEUS-{offer_id}",
        airline_code=airline_code,
        airline_name=airline_name,
        flight_number=flight_number,
        price_amount=amount,
        currency=_str(price.get("currency")) or "INR",
        cabin_class=cabin,
        baggage="Not provided by source",
        segments=provider_segments,
    )


def _flight_number(raw: dict[str, object], fallback_code: str) -> str:
    itineraries = raw.get("itineraries")
    if isinstance(itineraries, list):
        for itinerary in itineraries:
            if not isinstance(itinerary, dict):
                continue
            segments = itinerary.get("segments")
            if not isinstance(segments, list) or not segments:
                continue
            first = segments[0]
            if not isinstance(first, dict):
                continue
            carrier = _str(first.get("carrierCode")) or fallback_code
            number = _str(first.get("number"))
            if number:
                return f"{carrier} {number}"
    return f"{fallback_code} N/A"


def _cabin(raw: dict[str, object]) -> str:
    traveler_pricings = raw.get("travelerPricings")
    if not isinstance(traveler_pricings, list):
        return "Economy"
    for traveler in traveler_pricings:
        if not isinstance(traveler, dict):
            continue
        fares = traveler.get("fareDetailsBySegment")
        if not isinstance(fares, list):
            continue
        for fare in fares:
            if not isinstance(fare, dict):
                continue
            cabin = _str(fare.get("cabin"))
            if cabin:
                return cabin.title()
    return "Economy"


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


def _datetime(value: object) -> datetime | None:
    text = _str(value)
    if not text:
        return None
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=UTC)
    return parsed


