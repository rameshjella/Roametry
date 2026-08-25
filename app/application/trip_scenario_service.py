"""Application orchestration service for BUILD-07 deterministic trip what-if scenarios."""

from app.application.trip_planning_service import TripPlanningService
from app.models.planning_preview import ValidationMessage
from app.models.trips import (
    ScenarioPriority,
    TripOption,
    TripPlanningRequest,
    TripPlanningResponse,
    TripScenarioDecisionSignals,
    TripScenarioOptionDelta,
    TripScenarioRequest,
    TripScenarioResponse,
    TripScenarioValidationError,
)


class TripScenarioService:
    """Evaluates deterministic what-if scenarios on top of BUILD-06 trip planning."""

    def __init__(self, trip_planning_service: TripPlanningService) -> None:
        self._trip_planning_service = trip_planning_service

    def evaluate(self, request: TripScenarioRequest) -> TripScenarioResponse:
        original = self._trip_planning_service.plan_trip(request.base_request)
        validation_messages = self._validate_selection(original, request.selected_option_ids)
        if validation_messages:
            raise TripScenarioValidationError([item.model_dump() for item in validation_messages])

        adjusted_request = self._adjusted_request(request.base_request, request)
        adjusted = self._trip_planning_service.plan_trip(adjusted_request)
        adjusted_ranked = self._apply_priority_and_budget(adjusted, request.scenario.priority, request.scenario.budget_limit)

        deltas = self._build_deltas(
            original=original,
            adjusted=adjusted_ranked,
            selected_ids=request.selected_option_ids,
            scenario=request,
        )

        warnings = list(adjusted_ranked.warnings)
        if request.scenario.budget_limit is not None and not adjusted_ranked.trip_options:
            warnings.append("No adjusted options match your scenario budget limit.")

        return TripScenarioResponse(
            scenario=request.scenario,
            selected_option_ids=request.selected_option_ids,
            original=original,
            adjusted=adjusted_ranked,
            option_deltas=deltas,
            decision_signals=self._decision_signals(adjusted_ranked.trip_options),
            warnings=self._unique_list(warnings),
        )

    def _adjusted_request(
        self, base: TripPlanningRequest, request: TripScenarioRequest
    ) -> TripPlanningRequest:
        return TripPlanningRequest(
            origin=base.origin,
            destination=base.destination,
            departure_date=base.departure_date,
            return_date=base.return_date,
            travelers=request.scenario.travelers or base.travelers,
            rooms=request.scenario.rooms or base.rooms,
            trip_type=base.trip_type,
        )

    def _validate_selection(
        self, response: TripPlanningResponse, selected_ids: list[str]
    ) -> list[ValidationMessage]:
        available = {option.trip_option_id for option in response.trip_options}
        missing = [item for item in selected_ids if item not in available]
        if not missing:
            return []

        return [
            ValidationMessage(
                code="SELECTED_OPTION_NOT_FOUND",
                field="selected_option_ids",
                message=(
                    "One or more selected trip options are not available in the original result: "
                    + ", ".join(missing)
                ),
            )
        ]

    def _apply_priority_and_budget(
        self,
        response: TripPlanningResponse,
        priority: ScenarioPriority,
        budget_limit: float | None,
    ) -> TripPlanningResponse:
        options = list(response.trip_options)

        if budget_limit is not None:
            options = [
                option
                for option in options
                if option.pricing_summary.estimated_trip_total <= budget_limit
            ]

        if priority == "LOWEST_COST":
            options.sort(
                key=lambda option: (
                    option.pricing_summary.estimated_trip_total,
                    option.pricing_summary.flight_total,
                    option.pricing_summary.hotel_total,
                    option.trip_option_id,
                )
            )
        elif priority == "COMFORT":
            options.sort(
                key=lambda option: (
                    -option.hotel.demo_rating,
                    option.flight.stops,
                    option.pricing_summary.estimated_trip_total,
                    option.trip_option_id,
                )
            )

        updated = response.model_copy(deep=True)
        updated.trip_options = options
        updated.metadata.option_count = len(options)
        if priority != "BALANCED":
            updated.metadata.ordering_strategy = [
                f"scenario_priority_{priority.lower()}",
                *updated.metadata.ordering_strategy,
            ]
        return updated

    def _build_deltas(
        self,
        original: TripPlanningResponse,
        adjusted: TripPlanningResponse,
        selected_ids: list[str],
        scenario: TripScenarioRequest,
    ) -> list[TripScenarioOptionDelta]:
        original_index = {item.trip_option_id: idx + 1 for idx, item in enumerate(original.trip_options)}
        adjusted_index = {item.trip_option_id: idx + 1 for idx, item in enumerate(adjusted.trip_options)}
        adjusted_map = {item.trip_option_id: item for item in adjusted.trip_options}

        deltas: list[TripScenarioOptionDelta] = []
        for option_id in selected_ids:
            original_option = next(item for item in original.trip_options if item.trip_option_id == option_id)
            adjusted_option = adjusted_map.get(option_id)

            delta = self._delta_for_option(
                option_id=option_id,
                original_option=original_option,
                adjusted_option=adjusted_option,
                original_rank=original_index[option_id],
                adjusted_rank=adjusted_index.get(option_id),
                scenario=scenario,
            )
            deltas.append(delta)

        return deltas

    def _delta_for_option(
        self,
        option_id: str,
        original_option: TripOption,
        adjusted_option: TripOption | None,
        original_rank: int,
        adjusted_rank: int | None,
        scenario: TripScenarioRequest,
    ) -> TripScenarioOptionDelta:
        original_total = original_option.pricing_summary.estimated_trip_total
        adjusted_total = (
            adjusted_option.pricing_summary.estimated_trip_total
            if adjusted_option is not None
            else None
        )

        absolute_change = None
        percent_change = None
        if adjusted_total is not None:
            absolute_change = round(adjusted_total - original_total, 2)
            percent_change = (
                round((absolute_change / original_total) * 100, 2)
                if original_total > 0
                else None
            )

        reasons: list[str] = []
        if adjusted_option is None:
            reasons.append("Option no longer appears in the adjusted result set.")
        else:
            if adjusted_rank is not None and adjusted_rank != original_rank:
                reasons.append(f"Ranking changed from #{original_rank} to #{adjusted_rank}.")
            if absolute_change is not None and absolute_change != 0:
                direction = "increased" if absolute_change > 0 else "decreased"
                reasons.append(f"Trip total {direction} by INR {abs(absolute_change):,.0f}.")
            if scenario.scenario.rooms is not None and adjusted_option.pricing_summary.hotel_total != original_option.pricing_summary.hotel_total:
                reasons.append("Hotel total changed because room count changed.")
            if scenario.scenario.travelers is not None and adjusted_option.pricing_summary.flight_total != original_option.pricing_summary.flight_total:
                reasons.append("Flight total changed because traveler count changed.")
            if adjusted_option.fit_summary.label != original_option.fit_summary.label:
                reasons.append(
                    f"Fit changed from {original_option.fit_summary.label} to {adjusted_option.fit_summary.label}."
                )

        return TripScenarioOptionDelta(
            trip_option_id=option_id,
            original_rank=original_rank,
            adjusted_rank=adjusted_rank,
            original_total=round(original_total, 2),
            adjusted_total=round(adjusted_total, 2) if adjusted_total is not None else None,
            absolute_total_change=absolute_change,
            percent_total_change=percent_change,
            original_fit=original_option.fit_summary.label,
            adjusted_fit=adjusted_option.fit_summary.label if adjusted_option else None,
            changed=bool(reasons),
            change_reasons=reasons,
        )

    def _decision_signals(self, options: list[TripOption]) -> TripScenarioDecisionSignals:
        if not options:
            return TripScenarioDecisionSignals()

        lowest_total = min(options, key=lambda item: item.pricing_summary.estimated_trip_total)
        shortest = min(options, key=lambda item: item.flight.duration_minutes)
        fewest_stops = min(options, key=lambda item: (item.flight.stops, item.flight.duration_minutes))
        lowest_hotel = min(options, key=lambda item: item.pricing_summary.hotel_total)
        comfort = max(options, key=lambda item: (item.hotel.demo_rating, -item.flight.stops))

        return TripScenarioDecisionSignals(
            lowest_total_option_id=lowest_total.trip_option_id,
            shortest_flight_option_id=shortest.trip_option_id,
            fewest_stops_option_id=fewest_stops.trip_option_id,
            lowest_hotel_cost_option_id=lowest_hotel.trip_option_id,
            comfort_option_id=comfort.trip_option_id,
        )

    def _unique_list(self, values: list[str]) -> list[str]:
        seen: set[str] = set()
        result: list[str] = []
        for value in values:
            if value in seen:
                continue
            seen.add(value)
            result.append(value)
        return result

