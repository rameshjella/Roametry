"""Application orchestration service for BUILD-06 trip planning."""

from datetime import UTC, datetime
from typing import Protocol, cast

from app.models.flights import (
    FlightProviderError,
    FlightSearchRequest,
    FlightSearchResponse,
    FlightValidationError,
    SourceMode,
)
from app.models.hotels import (
    HotelProviderError,
    HotelSearchRequest,
    HotelSearchResponse,
    HotelValidationError,
)
from app.models.planning_preview import ValidationMessage
from app.models.trips import (
    DomainOutcome,
    NormalizedTripPlanningRequest,
    TripFitSummary,
    TripOption,
    TripOptionSource,
    TripPlanningExecutionError,
    TripPlanningMetadata,
    TripPlanningRequest,
    TripPlanningResponse,
    TripPlanningSourceMetadata,
    TripPlanningValidationError,
    TripPricingSummary,
    TripPlanningStatus,
    TripSourceMode,
    TripStaySummary,
    TripSummary,
)

_AIRPORT_TO_CITY: dict[str, str] = {
    "BLR": "Bengaluru",
    "BOM": "Mumbai",
    "DEL": "Delhi",
    "HYD": "Hyderabad",
    "MAA": "Chennai",
    "GOI": "Goa",
    "CCU": "Kolkata",
    "PNQ": "Pune",
    "JAI": "Jaipur",
}

_CITY_TO_AIRPORT: dict[str, str] = {value.upper(): key for key, value in _AIRPORT_TO_CITY.items()}

_OPTION_LIMIT = 5
_MAX_FLIGHTS = 3
_MAX_HOTELS = 3


class FlightSearchUseCase(Protocol):
    def search(self, request: FlightSearchRequest) -> FlightSearchResponse: ...


class HotelSearchUseCase(Protocol):
    def search(self, request: HotelSearchRequest) -> HotelSearchResponse: ...


class TripPlanningService:
    """Coordinates flight + hotel discovery and composes deterministic trip options."""

    def __init__(
        self,
        flight_search_service: FlightSearchUseCase,
        hotel_search_service: HotelSearchUseCase,
    ) -> None:
        self._flight_search_service = flight_search_service
        self._hotel_search_service = hotel_search_service

    def plan_trip(self, request: TripPlanningRequest) -> TripPlanningResponse:
        normalized = self._normalize_request(request)
        request_errors = self._validate_request(normalized)
        if request_errors:
            raise TripPlanningValidationError([item.model_dump() for item in request_errors])

        domain_outcomes: list[DomainOutcome] = []
        warnings: list[str] = []
        flight_response: FlightSearchResponse | None = None
        hotel_response: HotelSearchResponse | None = None
        flight_validation_details: list[dict[str, str]] | None = None
        hotel_validation_details: list[dict[str, str]] | None = None

        try:
            flight_response = self._flight_search_service.search(
                FlightSearchRequest(
                    origin=normalized.origin_airport_code,
                    destination=normalized.destination_airport_code,
                    departure_date=normalized.departure_date,
                    return_date=normalized.return_date,
                    travelers=normalized.travelers,
                    trip_type=normalized.trip_type,
                )
            )
            domain_outcomes.append(
                DomainOutcome(
                    domain="flight",
                    status="SUCCESS" if flight_response.results else "EMPTY",
                    result_count=len(flight_response.results),
                    message="Flight options available." if flight_response.results else "No flight options found.",
                    source_mode=flight_response.source.source_mode,
                    provider_id=flight_response.source.provider_id,
                    provider_name=flight_response.source.provider_name,
                )
            )
            warnings.extend(flight_response.warnings)
        except FlightValidationError as exc:
            domain_outcomes.append(
                DomainOutcome(
                    domain="flight",
                    status="VALIDATION_ERROR",
                    result_count=0,
                    message="Flight search validation failed for this trip request.",
                )
            )
            warnings.append("Flight options unavailable due to flight input validation.")
            flight_validation_details = exc.details
        except FlightProviderError:
            domain_outcomes.append(
                DomainOutcome(
                    domain="flight",
                    status="PROVIDER_ERROR",
                    result_count=0,
                    message="Flight service is temporarily unavailable.",
                )
            )
            warnings.append("Flight options are temporarily unavailable.")

        try:
            hotel_response = self._hotel_search_service.search(
                HotelSearchRequest(
                    destination=normalized.destination_city,
                    check_in_date=normalized.departure_date,
                    check_out_date=normalized.return_date,
                    guests=normalized.travelers,
                    rooms=normalized.rooms,
                )
            )
            domain_outcomes.append(
                DomainOutcome(
                    domain="hotel",
                    status="SUCCESS" if hotel_response.results else "EMPTY",
                    result_count=len(hotel_response.results),
                    message="Hotel options available." if hotel_response.results else "No hotel options found.",
                    source_mode=hotel_response.source.source_mode,
                    provider_id=hotel_response.source.provider_id,
                    provider_name=hotel_response.source.provider_name,
                )
            )
            warnings.extend(hotel_response.warnings)
        except HotelValidationError as exc:
            domain_outcomes.append(
                DomainOutcome(
                    domain="hotel",
                    status="VALIDATION_ERROR",
                    result_count=0,
                    message="Hotel search validation failed for this trip request.",
                )
            )
            warnings.append("Hotel options unavailable due to stay input validation.")
            hotel_validation_details = exc.details
        except HotelProviderError:
            domain_outcomes.append(
                DomainOutcome(
                    domain="hotel",
                    status="PROVIDER_ERROR",
                    result_count=0,
                    message="Hotel service is temporarily unavailable.",
                )
            )
            warnings.append("Hotel options are temporarily unavailable.")

        if flight_response is None and hotel_response is None:
            validation_details: list[dict[str, str]] = (
                (flight_validation_details or []) + (hotel_validation_details or [])
            )
            if validation_details:
                raise TripPlanningValidationError(validation_details)
            raise TripPlanningExecutionError("Trip planning failed because both domains are unavailable.")

        trip_options = self._compose_trip_options(
            normalized,
            flight_response,
            hotel_response,
            flight_response.source.source_mode if flight_response else None,
            hotel_response.source.source_mode if hotel_response else None,
        )
        planning_status: TripPlanningStatus = self._planning_status(
            domain_outcomes, trip_options
        )

        warnings.extend(self._build_resolution_warnings(normalized))

        summary = TripSummary(
            route=f"{normalized.origin_airport_code} -> {normalized.destination_city}",
            departure_date=normalized.departure_date,
            return_date=normalized.return_date,
            nights=(normalized.return_date - normalized.departure_date).days,
            travelers=normalized.travelers,
            rooms=normalized.rooms,
        )

        source_mode: TripSourceMode = self._resolve_trip_source_mode(
            flight_response, hotel_response
        )

        return TripPlanningResponse(
            planning_status=cast(TripPlanningStatus, planning_status),
            request=normalized,
            summary=summary,
            trip_options=trip_options,
            metadata=TripPlanningMetadata(
                option_count=len(trip_options),
                option_limit=_OPTION_LIMIT,
                ordering_strategy=[
                    "estimated_trip_total_asc",
                    "flight_total_asc",
                    "hotel_total_asc",
                    "trip_option_id_asc",
                ],
                combination_strategy=(
                    "bounded pairing across top 3 flights and top 3 hotels with deterministic rank-neighbor blending"
                ),
                generated_at=datetime.now(UTC),
            ),
            source=TripPlanningSourceMetadata(
                source_mode=cast(TripSourceMode, source_mode),
                flight_source=flight_response.source if flight_response else None,
                hotel_source=hotel_response.source if hotel_response else None,
            ),
            domain_outcomes=domain_outcomes,
            warnings=self._unique_list(warnings),
        )

    def _normalize_request(self, request: TripPlanningRequest) -> NormalizedTripPlanningRequest:
        origin_airport_code = self._resolve_airport_code(request.origin)
        destination_input = request.destination_context.city_or_locality if request.destination_context and request.destination_context.city_or_locality else request.destination
        destination_airport_code = self._resolve_airport_code(destination_input)
        destination_city = self._resolve_city_name(destination_input, destination_airport_code)

        return NormalizedTripPlanningRequest(
            origin=request.origin,
            destination=request.destination,
            departure_date=request.departure_date,
            return_date=request.return_date,
            travelers=request.travelers,
            rooms=request.rooms,
            trip_type=request.trip_type,
            origin_airport_code=origin_airport_code,
            destination_airport_code=destination_airport_code,
            destination_city=destination_city,
            destination_context=request.destination_context,
            trip_intent=request.trip_intent,
        )

    def _build_resolution_warnings(self, normalized: NormalizedTripPlanningRequest) -> list[str]:
        warnings: list[str] = []
        context = normalized.destination_context
        if context and context.source:
            warnings.append(
                f"Destination context reused from discovery source {context.source}."
            )
        if context and (context.latitude is None or context.longitude is None):
            warnings.append(
                "Destination coordinates are unavailable from the selected source. Geographic sequencing uses destination-level grouping only."
            )
        if not context:
            warnings.append(
                "Destination discovery context is unavailable for this request; itinerary enrichment may be limited."
            )
        return warnings

    def _validate_request(self, request: NormalizedTripPlanningRequest) -> list[ValidationMessage]:
        messages: list[ValidationMessage] = []

        if request.return_date < request.departure_date:
            messages.append(
                ValidationMessage(
                    code="RETURN_DATE_INVALID",
                    field="return_date",
                    message="Return date cannot be before departure date.",
                )
            )

        if request.return_date == request.departure_date:
            messages.append(
                ValidationMessage(
                    code="ZERO_NIGHT_TRIP",
                    field="return_date",
                    message="Trip must include at least one night.",
                )
            )

        return messages

    def _compose_trip_options(
        self,
        normalized,
        flight_response: FlightSearchResponse | None,
        hotel_response: HotelSearchResponse | None,
        flight_source_mode: SourceMode | None,
        hotel_source_mode: SourceMode | None,
    ) -> list[TripOption]:
        if not flight_response or not hotel_response:
            return []

        flights = flight_response.results[:_MAX_FLIGHTS]
        hotels = hotel_response.results[:_MAX_HOTELS]
        if not flights or not hotels:
            return []

        candidate_pairs: list[tuple[int, int]] = []
        for index in range(min(len(flights), len(hotels))):
            candidate_pairs.append((index, index))

        if len(flights) > 1 and len(hotels) > 1:
            candidate_pairs.extend([(0, 1), (1, 0)])
        if len(flights) > 2 and hotels:
            candidate_pairs.append((2, 0))

        options: list[TripOption] = []
        seen: set[str] = set()
        for flight_index, hotel_index in candidate_pairs:
            flight = flights[flight_index]
            hotel = hotels[hotel_index]
            if not self._is_compatible(flight.destination.code, hotel.location.city, normalized):
                continue

            option_id = f"TRIP-{flight.option_id}-{hotel.option_id}"
            if option_id in seen:
                continue

            seen.add(option_id)
            options.append(
                self._build_trip_option(
                    option_id,
                    flight,
                    hotel,
                    flight_source_mode,
                    hotel_source_mode,
                )
            )

        options.sort(
            key=lambda option: (
                option.pricing_summary.estimated_trip_total,
                option.pricing_summary.flight_total,
                option.pricing_summary.hotel_total,
                option.trip_option_id,
            )
        )
        return options[:_OPTION_LIMIT]

    def _is_compatible(self, flight_destination_code: str, hotel_city: str, normalized) -> bool:
        expected_city = _AIRPORT_TO_CITY.get(flight_destination_code, flight_destination_code).lower()
        return (
            expected_city == hotel_city.lower()
            and flight_destination_code == normalized.destination_airport_code
        )

    def _build_trip_option(
        self,
        option_id: str,
        flight,
        hotel,
        flight_source_mode: SourceMode | None,
        hotel_source_mode: SourceMode | None,
    ) -> TripOption:
        pricing = TripPricingSummary(
            flight_total=round(flight.price.amount, 2),
            hotel_total=round(hotel.price.total_stay_price, 2),
            estimated_trip_total=round(flight.price.amount + hotel.price.total_stay_price, 2),
            currency=flight.price.currency,
            notes=[
                "Estimated trip total = flight total + hotel total stay price.",
                "Taxes and ancillary fees are not modeled in demo mode.",
            ],
        )

        fit = self._trip_fit(flight, hotel, pricing.estimated_trip_total)
        resolved_flight_source: SourceMode = cast(SourceMode, flight_source_mode or "DEMO")
        resolved_hotel_source: SourceMode = cast(SourceMode, hotel_source_mode or "DEMO")
        resolved_trip_source: TripSourceMode = (
            "MIXED"
            if flight_source_mode and hotel_source_mode and flight_source_mode != hotel_source_mode
            else (flight_source_mode or hotel_source_mode or "UNKNOWN")
        )

        return TripOption(
            trip_option_id=option_id,
            flight=flight,
            hotel=hotel,
            stay_summary=TripStaySummary(
                city=hotel.location.city,
                nights=hotel.price.nights,
                check_in_date=hotel.check_in_date,
                check_out_date=hotel.check_out_date,
            ),
            pricing_summary=pricing,
            fit_summary=fit,
            explanation=self._build_explanation(flight, hotel, fit),
            source=TripOptionSource(
                flight_source=resolved_flight_source,
                hotel_source=resolved_hotel_source,
                trip_source_mode=resolved_trip_source,
            ),
        )

    def _trip_fit(self, flight, hotel, estimated_total: float) -> TripFitSummary:
        if flight.fit_hints.price_rank_hint == "low" and hotel.fit_hints.value_hint == "Good value":
            return TripFitSummary(label="VALUE", reasons=["Strong flight value", "Good hotel value"])

        if hotel.demo_rating >= 4.6 and flight.stops == 0:
            return TripFitSummary(label="COMFORT", reasons=["High-rated stay", "Non-stop flight"])

        return TripFitSummary(
            label="BALANCED",
            reasons=[
                "Balanced flight and stay trade-off",
                f"Estimated total INR {round(estimated_total):,}",
            ],
        )

    def _build_explanation(self, flight, hotel, fit: TripFitSummary) -> list[str]:
        return [
            *fit.reasons,
            f"Fits {hotel.price.nights}-night stay window",
            (
                "Flight departs in the morning"
                if flight.fit_hints.schedule_quality_hint == "early"
                else "Flight timing is in the daytime/evening"
            ),
        ]

    def _planning_status(
        self, domain_outcomes: list[DomainOutcome], trip_options: list[TripOption]
    ) -> TripPlanningStatus:
        statuses = {item.status for item in domain_outcomes}
        if trip_options and statuses.issubset({"SUCCESS", "EMPTY"}):
            return "COMPLETE"
        if not trip_options and statuses.issubset({"SUCCESS", "EMPTY"}):
            return "EMPTY"
        if any(status == "SUCCESS" for status in statuses):
            return "PARTIAL_SUCCESS"
        return "PARTIAL_SUCCESS"

    def _resolve_airport_code(self, value: str) -> str:
        normalized = value.upper()
        if normalized in _AIRPORT_TO_CITY:
            return normalized
        return _CITY_TO_AIRPORT.get(normalized, normalized)

    def _resolve_city_name(self, value: str, airport_code: str) -> str:
        if airport_code in _AIRPORT_TO_CITY:
            return _AIRPORT_TO_CITY[airport_code]
        return value.title()

    def _resolve_trip_source_mode(self, flight_response, hotel_response) -> TripSourceMode:
        if flight_response and hotel_response:
            if flight_response.source.source_mode == hotel_response.source.source_mode:
                return flight_response.source.source_mode
            return "MIXED"
        if flight_response:
            return flight_response.source.source_mode
        if hotel_response:
            return hotel_response.source.source_mode
        return "UNKNOWN"

    def _unique_list(self, values: list[str]) -> list[str]:
        seen: set[str] = set()
        result: list[str] = []
        for value in values:
            if value in seen:
                continue
            seen.add(value)
            result.append(value)
        return result

