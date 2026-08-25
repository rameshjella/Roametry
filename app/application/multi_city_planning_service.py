"""Application orchestration service for BUILD-11 deterministic multi-city planning."""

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
    MultiCityDomainOutcome,
    MultiCityJourneyLegOption,
    MultiCityJourneyStayOption,
    MultiCityPlanningExecutionError,
    MultiCityPlanningMetadata,
    MultiCityPlanningResponse,
    MultiCityPlanningSourceMetadata,
    MultiCityPlanningValidationError,
    MultiCityPriority,
    MultiCityTripOption,
    MultiCityTripRequest,
    NormalizedMultiCityTravelLeg,
    NormalizedMultiCityTripRequest,
    NormalizedMultiCityTripStay,
    TripFitSummary,
    TripOptionSource,
    TripPlanningStatus,
    TripPricingSummary,
    TripSourceMode,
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

_MAX_FLIGHTS_PER_LEG = 2
_MAX_HOTELS_PER_STAY = 2
_OPTION_LIMIT = 8


class FlightSearchUseCase(Protocol):
    def search(self, request: FlightSearchRequest) -> FlightSearchResponse: ...


class HotelSearchUseCase(Protocol):
    def search(self, request: HotelSearchRequest) -> HotelSearchResponse: ...


class MultiCityPlanningService:
    """Builds coherent multi-city options by reusing flight and hotel domain services."""

    def __init__(
        self,
        flight_search_service: FlightSearchUseCase,
        hotel_search_service: HotelSearchUseCase,
    ) -> None:
        self._flight_search_service = flight_search_service
        self._hotel_search_service = hotel_search_service

    def plan_journey(self, request: MultiCityTripRequest) -> MultiCityPlanningResponse:
        normalized = self._normalize_request(request)
        validation_errors = self._validate_request(normalized)
        if validation_errors:
            raise MultiCityPlanningValidationError(
                [item.model_dump() for item in validation_errors]
            )

        domain_outcomes: list[MultiCityDomainOutcome] = []
        warnings: list[str] = []
        leg_candidates: dict[int, list] = {}
        stay_candidates: dict[int, list] = {}
        flight_source_modes: list[SourceMode] = []
        hotel_source_modes: list[SourceMode] = []
        flight_validation_details: list[dict[str, str]] = []
        hotel_validation_details: list[dict[str, str]] = []

        for leg in normalized.legs:
            try:
                flight_response = self._flight_search_service.search(
                    FlightSearchRequest(
                        origin=leg.origin_airport_code,
                        destination=leg.destination_airport_code,
                        departure_date=leg.departure_date,
                        return_date=None,
                        travelers=normalized.travelers,
                        trip_type="ONE_WAY",
                    )
                )
                results = flight_response.results[:_MAX_FLIGHTS_PER_LEG]
                leg_candidates[leg.sequence] = results
                flight_source_modes.append(flight_response.source.source_mode)
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="LEG",
                        sequence=leg.sequence,
                        domain="flight",
                        status="SUCCESS" if results else "EMPTY",
                        result_count=len(results),
                        message=(
                            "Flight options available for this leg."
                            if results
                            else "No flight options found for this leg."
                        ),
                        source_mode=flight_response.source.source_mode,
                        provider_id=flight_response.source.provider_id,
                        provider_name=flight_response.source.provider_name,
                    )
                )
                warnings.extend(flight_response.warnings)
            except FlightValidationError as exc:
                leg_candidates[leg.sequence] = []
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="LEG",
                        sequence=leg.sequence,
                        domain="flight",
                        status="VALIDATION_ERROR",
                        result_count=0,
                        message="Flight search validation failed for this leg.",
                    )
                )
                warnings.append(f"Leg {leg.sequence} flight validation failed.")
                flight_validation_details.extend(exc.details)
            except FlightProviderError:
                leg_candidates[leg.sequence] = []
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="LEG",
                        sequence=leg.sequence,
                        domain="flight",
                        status="PROVIDER_ERROR",
                        result_count=0,
                        message="Flight service is temporarily unavailable for this leg.",
                    )
                )
                warnings.append(f"Leg {leg.sequence} flight options are temporarily unavailable.")

        for stay in normalized.stays:
            try:
                hotel_response = self._hotel_search_service.search(
                    HotelSearchRequest(
                        destination=stay.destination_city,
                        check_in_date=stay.check_in_date,
                        check_out_date=stay.check_out_date,
                        guests=stay.travelers,
                        rooms=stay.rooms,
                    )
                )
                results = hotel_response.results[:_MAX_HOTELS_PER_STAY]
                stay_candidates[stay.sequence] = results
                hotel_source_modes.append(hotel_response.source.source_mode)
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="STAY",
                        sequence=stay.sequence,
                        domain="hotel",
                        status="SUCCESS" if results else "EMPTY",
                        result_count=len(results),
                        message=(
                            "Hotel options available for this stay."
                            if results
                            else "No hotel options found for this stay."
                        ),
                        source_mode=hotel_response.source.source_mode,
                        provider_id=hotel_response.source.provider_id,
                        provider_name=hotel_response.source.provider_name,
                    )
                )
                warnings.extend(hotel_response.warnings)
            except HotelValidationError as exc:
                stay_candidates[stay.sequence] = []
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="STAY",
                        sequence=stay.sequence,
                        domain="hotel",
                        status="VALIDATION_ERROR",
                        result_count=0,
                        message="Hotel search validation failed for this stay.",
                    )
                )
                warnings.append(f"Stay {stay.sequence} hotel validation failed.")
                hotel_validation_details.extend(exc.details)
            except HotelProviderError:
                stay_candidates[stay.sequence] = []
                domain_outcomes.append(
                    MultiCityDomainOutcome(
                        scope="STAY",
                        sequence=stay.sequence,
                        domain="hotel",
                        status="PROVIDER_ERROR",
                        result_count=0,
                        message="Hotel service is temporarily unavailable for this stay.",
                    )
                )
                warnings.append(f"Stay {stay.sequence} hotel options are temporarily unavailable.")

        has_any_success = any(item.status == "SUCCESS" for item in domain_outcomes)
        if not has_any_success:
            validation_details = flight_validation_details + hotel_validation_details
            if validation_details:
                raise MultiCityPlanningValidationError(validation_details)
            raise MultiCityPlanningExecutionError(
                "Multi-city planning failed because all flight and hotel domains are unavailable."
            )

        trip_options = self._compose_options(
            normalized,
            leg_candidates,
            stay_candidates,
            flight_source_modes,
            hotel_source_modes,
        )

        if normalized.budget_limit is not None:
            trip_options = [
                item
                for item in trip_options
                if item.pricing_summary.estimated_trip_total <= normalized.budget_limit
            ]

        trip_options.sort(
            key=lambda item: self._sort_tuple(item, normalized.priority)
        )
        trip_options = trip_options[:_OPTION_LIMIT]

        statuses = {item.status for item in domain_outcomes}
        planning_status: TripPlanningStatus
        if trip_options and statuses.issubset({"SUCCESS", "EMPTY"}):
            planning_status = "COMPLETE"
        elif not trip_options and statuses.issubset({"SUCCESS", "EMPTY"}):
            planning_status = "EMPTY"
        else:
            planning_status = "PARTIAL_SUCCESS"

        source_mode = self._resolve_source_mode(flight_source_modes, hotel_source_modes)

        return MultiCityPlanningResponse(
            planning_status=planning_status,
            request=normalized,
            trip_options=trip_options,
            metadata=MultiCityPlanningMetadata(
                option_count=len(trip_options),
                option_limit=_OPTION_LIMIT,
                max_flights_per_leg=_MAX_FLIGHTS_PER_LEG,
                max_hotels_per_stay=_MAX_HOTELS_PER_STAY,
                ordering_strategy=[
                    f"priority_{normalized.priority.lower()}",
                    "estimated_trip_total_asc",
                    "transportation_total_asc",
                    "accommodation_total_asc",
                    "multi_city_option_id_asc",
                ],
                combination_strategy=(
                    "bounded base-plus-variants composition over top 2 flights per leg and top 2 hotels per stay"
                ),
                generated_at=datetime.now(UTC),
            ),
            source=MultiCityPlanningSourceMetadata(
                source_mode=cast(TripSourceMode, source_mode),
                flight_source_modes=sorted(set(flight_source_modes)),
                hotel_source_modes=sorted(set(hotel_source_modes)),
            ),
            domain_outcomes=domain_outcomes,
            can_generate_complete_journeys=bool(trip_options),
            warnings=self._unique_list(warnings),
        )

    def _normalize_request(self, request: MultiCityTripRequest) -> NormalizedMultiCityTripRequest:
        normalized_legs = sorted(request.legs, key=lambda item: item.sequence)
        normalized_stays = sorted(request.stays, key=lambda item: item.sequence)

        legs = [
            NormalizedMultiCityTravelLeg(
                sequence=item.sequence,
                origin=item.origin,
                destination=item.destination,
                departure_date=item.departure_date,
                origin_airport_code=self._resolve_airport_code(item.origin),
                destination_airport_code=self._resolve_airport_code(item.destination),
                destination_city=self._resolve_city_name(item.destination),
            )
            for item in normalized_legs
        ]

        stays = [
            NormalizedMultiCityTripStay(
                sequence=item.sequence,
                destination=item.destination,
                destination_city=self._resolve_city_name(item.destination),
                check_in_date=item.check_in_date,
                check_out_date=item.check_out_date,
                travelers=item.travelers or request.travelers,
                rooms=item.rooms or request.rooms,
            )
            for item in normalized_stays
        ]

        return NormalizedMultiCityTripRequest(
            travelers=request.travelers,
            rooms=request.rooms,
            trip_type="ONE_WAY",
            priority=request.priority,
            budget_limit=request.budget_limit,
            legs=legs,
            stays=stays,
        )

    def _validate_request(
        self, request: NormalizedMultiCityTripRequest
    ) -> list[ValidationMessage]:
        messages: list[ValidationMessage] = []

        if len(request.legs) < 2:
            messages.append(
                ValidationMessage(
                    code="MULTI_CITY_MIN_LEGS",
                    field="legs",
                    message="Multi-city planning requires at least two travel legs.",
                )
            )

        expected_leg_sequence = list(range(1, len(request.legs) + 1))
        leg_sequence = [item.sequence for item in request.legs]
        if leg_sequence != expected_leg_sequence:
            messages.append(
                ValidationMessage(
                    code="LEG_SEQUENCE_INVALID",
                    field="legs",
                    message="Travel legs must use contiguous sequence values starting at 1.",
                )
            )

        expected_stay_sequence = list(range(1, len(request.stays) + 1))
        stay_sequence = [item.sequence for item in request.stays]
        if stay_sequence != expected_stay_sequence:
            messages.append(
                ValidationMessage(
                    code="STAY_SEQUENCE_INVALID",
                    field="stays",
                    message="Stays must use contiguous sequence values starting at 1.",
                )
            )

        for index in range(len(request.legs) - 1):
            current_leg = request.legs[index]
            next_leg = request.legs[index + 1]
            if current_leg.destination_airport_code != next_leg.origin_airport_code:
                messages.append(
                    ValidationMessage(
                        code="LEG_CONTINUITY_INVALID",
                        field=f"legs[{index + 1}]",
                        message=(
                            "Leg continuity is invalid. "
                            f"Leg {current_leg.sequence} destination must match leg {next_leg.sequence} origin."
                        ),
                    )
                )

            if next_leg.departure_date < current_leg.departure_date:
                messages.append(
                    ValidationMessage(
                        code="LEG_DATE_ORDER_INVALID",
                        field=f"legs[{index + 1}].departure_date",
                        message="Leg departure dates must be chronological.",
                    )
                )

        for stay in request.stays:
            if stay.check_in_date >= stay.check_out_date:
                messages.append(
                    ValidationMessage(
                        code="STAY_DATE_INVALID",
                        field=f"stays[{stay.sequence - 1}].check_out_date",
                        message="Stay check-out date must be after check-in date.",
                    )
                )
                continue

            if stay.sequence > len(request.legs):
                messages.append(
                    ValidationMessage(
                        code="STAY_SEQUENCE_OUT_OF_RANGE",
                        field=f"stays[{stay.sequence - 1}].sequence",
                        message="Stay sequence must map to an existing journey leg.",
                    )
                )
                continue

            arrival_leg = request.legs[stay.sequence - 1]
            if stay.destination_city.lower() != arrival_leg.destination_city.lower():
                messages.append(
                    ValidationMessage(
                        code="STAY_DESTINATION_MISMATCH",
                        field=f"stays[{stay.sequence - 1}].destination",
                        message=(
                            "Stay destination must match the destination reached by its journey leg."
                        ),
                    )
                )

            if stay.check_in_date < arrival_leg.departure_date:
                messages.append(
                    ValidationMessage(
                        code="STAY_BEFORE_ARRIVAL",
                        field=f"stays[{stay.sequence - 1}].check_in_date",
                        message="Stay check-in cannot begin before arrival on the mapped leg.",
                    )
                )

            if stay.sequence < len(request.legs):
                next_leg = request.legs[stay.sequence]
                if stay.check_out_date > next_leg.departure_date:
                    messages.append(
                        ValidationMessage(
                            code="STAY_AFTER_NEXT_DEPARTURE",
                            field=f"stays[{stay.sequence - 1}].check_out_date",
                            message=(
                                "Stay check-out cannot be after the departure date of the next leg."
                            ),
                        )
                    )

        return messages

    def _compose_options(
        self,
        request: NormalizedMultiCityTripRequest,
        leg_candidates: dict[int, list],
        stay_candidates: dict[int, list],
        flight_source_modes: list[SourceMode],
        hotel_source_modes: list[SourceMode],
    ) -> list[MultiCityTripOption]:
        if any(not leg_candidates.get(item.sequence) for item in request.legs):
            return []
        if any(not stay_candidates.get(item.sequence) for item in request.stays):
            return []

        variants: list[tuple[dict[int, int], dict[int, int]]] = []
        base_leg_indexes = {item.sequence: 0 for item in request.legs}
        base_stay_indexes = {item.sequence: 0 for item in request.stays}
        variants.append((base_leg_indexes, base_stay_indexes))

        for leg in request.legs:
            if len(leg_candidates[leg.sequence]) > 1:
                variant_leg_indexes = dict(base_leg_indexes)
                variant_leg_indexes[leg.sequence] = 1
                variants.append((variant_leg_indexes, dict(base_stay_indexes)))

        for stay in request.stays:
            if len(stay_candidates[stay.sequence]) > 1:
                variant_stay_indexes = dict(base_stay_indexes)
                variant_stay_indexes[stay.sequence] = 1
                variants.append((dict(base_leg_indexes), variant_stay_indexes))

        options: list[MultiCityTripOption] = []
        seen: set[str] = set()
        for leg_indexes, stay_indexes in variants:
            legs_payload: list[MultiCityJourneyLegOption] = []
            stays_payload: list[MultiCityJourneyStayOption] = []
            transport_total = 0.0
            accommodation_total = 0.0
            comfort_total = 0.0
            stops_total = 0
            value_hits = 0

            compatible = True
            for leg in request.legs:
                selected_flight = leg_candidates[leg.sequence][leg_indexes[leg.sequence]]
                if selected_flight.destination.code != leg.destination_airport_code:
                    compatible = False
                    break
                legs_payload.append(
                    MultiCityJourneyLegOption(
                        sequence=leg.sequence,
                        origin_airport_code=leg.origin_airport_code,
                        destination_airport_code=leg.destination_airport_code,
                        departure_date=leg.departure_date,
                        flight=selected_flight,
                    )
                )
                transport_total += selected_flight.price.amount
                stops_total += selected_flight.stops
                if selected_flight.fit_hints.price_rank_hint == "low":
                    value_hits += 1

            if not compatible:
                continue

            leg_lookup = {item.sequence: item for item in legs_payload}
            for stay in request.stays:
                selected_hotel = stay_candidates[stay.sequence][stay_indexes[stay.sequence]]
                mapped_leg = leg_lookup.get(stay.sequence)
                if mapped_leg is None:
                    compatible = False
                    break
                if selected_hotel.location.city.lower() != stay.destination_city.lower():
                    compatible = False
                    break
                arrival_date = mapped_leg.flight.arrival_time.date()
                if selected_hotel.check_in_date < arrival_date:
                    compatible = False
                    break

                stays_payload.append(
                    MultiCityJourneyStayOption(
                        sequence=stay.sequence,
                        destination_city=stay.destination_city,
                        check_in_date=stay.check_in_date,
                        check_out_date=stay.check_out_date,
                        travelers=stay.travelers,
                        rooms=stay.rooms,
                        hotel=selected_hotel,
                    )
                )
                accommodation_total += selected_hotel.price.total_stay_price
                comfort_total += selected_hotel.demo_rating
                if selected_hotel.fit_hints.value_hint == "Good value":
                    value_hits += 1

            if not compatible:
                continue

            option_id = self._option_id(legs_payload, stays_payload)
            if option_id in seen:
                continue
            seen.add(option_id)

            fit = self._fit_summary(
                comfort_average=comfort_total / max(len(stays_payload), 1),
                total_stops=stops_total,
                value_hits=value_hits,
                leg_count=len(legs_payload),
                stay_count=len(stays_payload),
            )
            trip_source_mode = self._resolve_source_mode(
                flight_source_modes,
                hotel_source_modes,
            )
            total = round(transport_total + accommodation_total, 2)
            options.append(
                MultiCityTripOption(
                    multi_city_option_id=option_id,
                    route=self._route_text(request.legs),
                    legs=legs_payload,
                    stays=stays_payload,
                    pricing_summary=TripPricingSummary(
                        flight_total=round(transport_total, 2),
                        hotel_total=round(accommodation_total, 2),
                        estimated_trip_total=total,
                        currency="INR",
                        notes=[
                            "Estimated trip total = total transportation + total accommodation.",
                            "Taxes and ancillary fees are not modeled in demo mode.",
                        ],
                    ),
                    fit_summary=fit,
                    explanation=self._explanation(
                        fit,
                        total_stops=stops_total,
                        value_hits=value_hits,
                        leg_count=len(legs_payload),
                    ),
                    source=TripOptionSource(
                        flight_source=cast(SourceMode, flight_source_modes[0] if flight_source_modes else "DEMO"),
                        hotel_source=cast(SourceMode, hotel_source_modes[0] if hotel_source_modes else "DEMO"),
                        trip_source_mode=cast(TripSourceMode, trip_source_mode),
                    ),
                )
            )

        return options

    def _fit_summary(
        self,
        comfort_average: float,
        total_stops: int,
        value_hits: int,
        leg_count: int,
        stay_count: int,
    ) -> TripFitSummary:
        if value_hits >= max(1, stay_count):
            return TripFitSummary(label="VALUE", reasons=["Strong value signals across legs and stays"])

        if comfort_average >= 4.5 and total_stops <= leg_count:
            return TripFitSummary(label="COMFORT", reasons=["Higher comfort signals with fewer stops"])

        return TripFitSummary(
            label="BALANCED",
            reasons=["Balanced transportation and accommodation trade-off"],
        )

    def _explanation(
        self,
        fit: TripFitSummary,
        total_stops: int,
        value_hits: int,
        leg_count: int,
    ) -> list[str]:
        lines = list(fit.reasons)
        lines.append(f"{total_stops} total stops across {leg_count} legs")
        if value_hits > 0:
            lines.append(f"{value_hits} value signal(s) found in canonical fare and stay hints")
        return lines

    def _sort_tuple(self, option: MultiCityTripOption, priority: MultiCityPriority) -> tuple:
        pricing = option.pricing_summary
        comfort_average = (
            sum(item.hotel.demo_rating for item in option.stays) / max(len(option.stays), 1)
        )
        stop_count = sum(item.flight.stops for item in option.legs)
        value_hits = sum(
            1
            for item in option.legs
            if item.flight.fit_hints.price_rank_hint == "low"
        ) + sum(
            1
            for item in option.stays
            if item.hotel.fit_hints.value_hint == "Good value"
        )

        if priority == "LOWEST_COST":
            return (
                pricing.estimated_trip_total,
                pricing.flight_total,
                pricing.hotel_total,
                option.multi_city_option_id,
            )

        if priority == "COMFORT":
            return (
                -comfort_average,
                stop_count,
                pricing.estimated_trip_total,
                option.multi_city_option_id,
            )

        if priority == "BEST_VALUE":
            return (
                -value_hits,
                pricing.estimated_trip_total,
                pricing.flight_total,
                option.multi_city_option_id,
            )

        return (
            abs(pricing.flight_total - pricing.hotel_total),
            pricing.estimated_trip_total,
            pricing.flight_total,
            pricing.hotel_total,
            option.multi_city_option_id,
        )

    def _route_text(self, legs: list[NormalizedMultiCityTravelLeg]) -> str:
        if not legs:
            return ""
        stops = [legs[0].origin_airport_code, *[item.destination_airport_code for item in legs]]
        return " -> ".join(stops)

    def _option_id(
        self,
        legs: list[MultiCityJourneyLegOption],
        stays: list[MultiCityJourneyStayOption],
    ) -> str:
        leg_part = "-".join(item.flight.option_id for item in legs)
        stay_part = "-".join(item.hotel.option_id for item in stays)
        return f"MC-{leg_part}__{stay_part}"

    def _resolve_airport_code(self, value: str) -> str:
        normalized = value.upper()
        if normalized in _AIRPORT_TO_CITY:
            return normalized
        return _CITY_TO_AIRPORT.get(normalized, normalized)

    def _resolve_city_name(self, value: str) -> str:
        airport_code = self._resolve_airport_code(value)
        if airport_code in _AIRPORT_TO_CITY:
            return _AIRPORT_TO_CITY[airport_code]
        return value.title()

    def _resolve_source_mode(
        self, flight_modes: list[SourceMode], hotel_modes: list[SourceMode]
    ) -> TripSourceMode:
        modes = [*flight_modes, *hotel_modes]
        if not modes:
            return "UNKNOWN"
        if len(set(modes)) == 1:
            return modes[0]
        return "MIXED"

    def _unique_list(self, values: list[str]) -> list[str]:
        seen: set[str] = set()
        result: list[str] = []
        for value in values:
            if value in seen:
                continue
            seen.add(value)
            result.append(value)
        return result

