"""Application service for BUILD-04 flight discovery."""

from datetime import UTC, datetime
from typing import Literal, cast

from app.models.flights import (
    Airline,
    Airport,
    FlightFitHints,
    FlightOption,
    FlightProviderError,
    FlightSearchMetadata,
    FlightSearchRequest,
    FlightSearchResponse,
    FlightSegment,
    FlightSourceMetadata,
    FlightValidationError,
    NormalizedFlightSearchRequest,
    Price,
    ProviderFlightRecord,
    ProviderFlightSearchRequest,
)
from app.models.planning_preview import ValidationMessage
from app.providers.flight_provider import FlightProvider


_AIRPORTS: dict[str, tuple[str, str]] = {
    "BLR": ("Bengaluru", "Kempegowda International Airport"),
    "BOM": ("Mumbai", "Chhatrapati Shivaji Maharaj International Airport"),
    "DEL": ("Delhi", "Indira Gandhi International Airport"),
    "HYD": ("Hyderabad", "Rajiv Gandhi International Airport"),
    "MAA": ("Chennai", "Chennai International Airport"),
    "GOI": ("Goa", "Dabolim Airport"),
    "CCU": ("Kolkata", "Netaji Subhas Chandra Bose International Airport"),
    "PNQ": ("Pune", "Pune Airport"),
    "JAI": ("Jaipur", "Jaipur International Airport"),
}


class FlightSearchService:
    """Validates request, invokes provider, and normalizes canonical response."""

    def __init__(self, provider: FlightProvider) -> None:
        self.provider = provider

    def search(self, request: FlightSearchRequest) -> FlightSearchResponse:
        normalized = self._normalize_request(request)
        validation_errors = self._validate(normalized)
        if validation_errors:
            raise FlightValidationError([item.model_dump() for item in validation_errors])

        provider_request = ProviderFlightSearchRequest(**normalized.model_dump())

        try:
            provider_result = self.provider.search_flights(provider_request)
        except FlightProviderError:
            raise
        except Exception as exc:  # pragma: no cover - protective boundary
            raise FlightProviderError("Provider request failed.") from exc

        options = [
            self._normalize_option(raw, normalized)
            for raw in provider_result.options
            if raw.segments
        ]
        options.sort(key=lambda item: (item.price.amount, item.duration_minutes, item.stops))

        return FlightSearchResponse(
            request=normalized,
            results=options,
            metadata=FlightSearchMetadata(
                result_count=len(options),
                sort_strategy=["price_asc", "duration_minutes_asc", "stops_asc"],
                generated_at=datetime.now(UTC),
            ),
            source=FlightSourceMetadata(
                source_mode=provider_result.source_mode,
                provider_id=provider_result.provider_id,
                provider_name=provider_result.provider_name,
                retrieved_at=provider_result.retrieved_at,
            ),
            warnings=provider_result.warnings,
        )

    def _normalize_request(
        self, request: FlightSearchRequest
    ) -> NormalizedFlightSearchRequest:
        return NormalizedFlightSearchRequest(
            origin=request.origin.upper(),
            destination=request.destination.upper(),
            departure_date=request.departure_date,
            return_date=request.return_date,
            travelers=request.travelers,
            trip_type=request.trip_type,
        )

    def _validate(
        self, request: NormalizedFlightSearchRequest
    ) -> list[ValidationMessage]:
        messages: list[ValidationMessage] = []

        if not request.origin:
            messages.append(
                ValidationMessage(
                    code="ORIGIN_REQUIRED",
                    field="origin",
                    message="Origin is required.",
                )
            )

        if not request.destination:
            messages.append(
                ValidationMessage(
                    code="DESTINATION_REQUIRED",
                    field="destination",
                    message="Destination is required.",
                )
            )

        if request.origin and request.destination and request.origin == request.destination:
            messages.append(
                ValidationMessage(
                    code="ROUTE_INVALID",
                    field="destination",
                    message="Origin and destination must be different.",
                )
            )

        if request.trip_type == "ROUND_TRIP" and request.return_date is None:
            messages.append(
                ValidationMessage(
                    code="RETURN_DATE_REQUIRED",
                    field="return_date",
                    message="Return date is required for round-trip search.",
                )
            )

        if request.return_date and request.return_date < request.departure_date:
            messages.append(
                ValidationMessage(
                    code="RETURN_DATE_INVALID",
                    field="return_date",
                    message="Return date cannot be before departure date.",
                )
            )

        return messages

    def _normalize_option(
        self, raw: ProviderFlightRecord, request: NormalizedFlightSearchRequest
    ) -> FlightOption:
        first_segment = raw.segments[0]
        summary_minutes = first_segment.duration_minutes
        summary_stops = first_segment.stops

        return FlightOption(
            option_id=raw.provider_option_id,
            airline=Airline(code=raw.airline_code, name=raw.airline_name),
            flight_number=raw.flight_number,
            origin=self._airport(request.origin),
            destination=self._airport(request.destination),
            departure_time=first_segment.departure_time,
            arrival_time=first_segment.arrival_time,
            duration_minutes=summary_minutes,
            duration_text=self._duration_text(summary_minutes),
            stops=summary_stops,
            cabin_class=raw.cabin_class,
            baggage=raw.baggage,
            price=Price(amount=raw.price_amount, currency=raw.currency),
            segments=[
                FlightSegment(
                    segment_id=segment.segment_id,
                    origin=self._airport(segment.origin_code),
                    destination=self._airport(segment.destination_code),
                    departure_time=segment.departure_time,
                    arrival_time=segment.arrival_time,
                    duration_minutes=segment.duration_minutes,
                    stops=segment.stops,
                )
                for segment in raw.segments
            ],
            fit_hints=FlightFitHints(
                price_rank_hint=cast(Literal["low", "mid", "high"], self._price_hint(raw.price_amount)),
                duration_minutes=summary_minutes,
                stops=summary_stops,
                schedule_quality_hint=cast(
                    Literal["early", "midday", "late"],
                    self._schedule_hint(first_segment.departure_time.hour),
                ),
            ),
        )

    def _airport(self, code: str) -> Airport:
        city, name = _AIRPORTS.get(code, (code, f"{code} Airport"))
        return Airport(code=code, city=city, name=name)

    def _duration_text(self, minutes: int) -> str:
        hours = minutes // 60
        remainder = minutes % 60
        return f"{hours}h {remainder:02d}m"

    def _price_hint(self, amount: float) -> Literal["low", "mid", "high"]:
        if amount < 9000:
            return "low"
        if amount < 13500:
            return "mid"
        return "high"

    def _schedule_hint(self, hour: int) -> Literal["early", "midday", "late"]:
        if hour < 10:
            return "early"
        if hour < 16:
            return "midday"
        return "late"



