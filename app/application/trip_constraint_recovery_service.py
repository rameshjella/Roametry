"""Deterministic BUILD-15 constraint relaxation and decision recovery service."""

from dataclasses import dataclass
from typing import Literal, cast

from app.application.trip_preference_service import ConstraintAwarePlanningService
from app.models.trips import (
    ConstraintAwareMultiCityPlanningResponse,
    ConstraintAwareTripPlanningResponse,
    ConstraintRecoveryDiagnostic,
    ConstraintRecoveryMetadata,
    ConstraintRecoveryOriginalOutcome,
    ConstraintRecoveryRequest,
    ConstraintRecoveryResponse,
    ConstraintRecoveryStatus,
    ConstraintRecoverySuggestion,
    ConstraintAwareTripOptionResult,
    ConstraintAwareMultiCityOptionResult,
    JourneyKind,
    MultiCityTripOption,
    TripSourceMode,
    TripOption,
    TravelPreferenceProfile,
)


@dataclass(frozen=True)
class _RelaxationCandidate:
    constraint_id: str
    original_value: float
    proposed_value: float
    relaxation_type: Literal["INCREASE_MAX", "DECREASE_MIN"]
    step_size: float
    affected_scope: str


class TripConstraintRecoveryService:
    """Evaluates bounded, deterministic hard-constraint relaxations without mutating user intent."""

    def __init__(self, preference_service: ConstraintAwarePlanningService) -> None:
        self._preference_service = preference_service

    def evaluate(self, request: ConstraintRecoveryRequest) -> ConstraintRecoveryResponse:
        original = self._evaluate_with_preferences(request.journey_kind, request)
        original_outcome = self._build_original_outcome(request.journey_kind, original)
        original_best_cost = original_outcome.best_option_estimated_total

        if original_outcome.eligible_candidates > 0:
            return ConstraintRecoveryResponse(
                original_request=request,
                original_outcome=original_outcome,
                recovery_status="NO_RECOVERY_NEEDED",
                suggestions=[],
                metadata=ConstraintRecoveryMetadata(
                    evaluated_suggestion_count=0,
                    returned_suggestion_count=0,
                    recovery_limit=request.recovery_limit,
                    ordering_strategy=["no_recovery_needed"],
                ),
                source=self._resolve_source_mode(request.journey_kind, original),
                warnings=[],
            )

        candidates = self._generate_relaxation_candidates(request.preference_profile)
        if not candidates:
            return ConstraintRecoveryResponse(
                original_request=request,
                original_outcome=original_outcome,
                recovery_status="NO_RECOVERY_FOUND",
                suggestions=[],
                metadata=ConstraintRecoveryMetadata(
                    evaluated_suggestion_count=0,
                    returned_suggestion_count=0,
                    recovery_limit=request.recovery_limit,
                    ordering_strategy=["no_relaxable_constraints"],
                ),
                source=self._resolve_source_mode(request.journey_kind, original),
                warnings=["No relaxable hard constraints were provided."],
            )

        evaluated: list[
            tuple[
                _RelaxationCandidate,
                int,
                float | None,
                int | None,
                str | None,
                str | None,
                ConstraintRecoveryDiagnostic | None,
                str,
            ]
        ] = []
        for candidate in candidates:
            relaxed_profile = self._build_relaxed_profile(request.preference_profile, candidate)
            relaxed_response = self._evaluate_with_preferences(
                request.journey_kind,
                request,
                override_preferences=relaxed_profile,
            )
            eligible_count = relaxed_response.summary.eligible_candidates
            best_id, best_cost, best_score, best_fit = self._best_option_projection(
                request.journey_kind, relaxed_response
            )
            best_option = self._resolve_best_option(request.journey_kind, relaxed_response)
            diagnostic = self._build_recovery_diagnostic(
                candidate,
                request.journey_kind,
                best_option,
            )
            evaluated.append(
                (
                    candidate,
                    eligible_count,
                    best_cost,
                    best_score,
                    best_fit,
                    best_id,
                    diagnostic,
                    self._resolve_source_mode(request.journey_kind, relaxed_response),
                )
            )

        recoverable = [item for item in evaluated if item[1] > 0]
        if not recoverable:
            return ConstraintRecoveryResponse(
                original_request=request,
                original_outcome=original_outcome,
                recovery_status="NO_RECOVERY_FOUND",
                suggestions=[],
                metadata=ConstraintRecoveryMetadata(
                    evaluated_suggestion_count=len(evaluated),
                    returned_suggestion_count=0,
                    recovery_limit=request.recovery_limit,
                    ordering_strategy=[
                        "smallest_relaxation_asc",
                        "eligible_candidates_desc",
                        "estimated_total_asc",
                        "score_desc",
                        "constraint_id_asc",
                    ],
                ),
                source=self._resolve_source_mode(request.journey_kind, original),
                warnings=["No controlled relaxation produced a valid option."],
            )

        ranked = sorted(
            recoverable,
            key=lambda item: (
                item[0].step_size,
                -item[1],
                (item[2] if item[2] is not None else float("inf")),
                -(item[3] if item[3] is not None else -1),
                item[0].constraint_id,
                item[0].proposed_value,
            ),
        )

        limited = ranked[: request.recovery_limit]
        suggestions: list[ConstraintRecoverySuggestion] = []
        for index, item in enumerate(limited, start=1):
            (
                candidate,
                eligible_count,
                best_cost,
                best_score,
                best_fit,
                best_id,
                diagnostic,
                _source,
            ) = item
            proposed_preferences = self._build_relaxed_profile(
                request.preference_profile,
                candidate,
            )
            cost_delta_text = "N/A"
            if original_best_cost is not None and best_cost is not None:
                delta = best_cost - original_best_cost
                if delta == 0:
                    cost_delta_text = "no change"
                elif delta > 0:
                    cost_delta_text = f"INR {round(delta):,} higher"
                else:
                    cost_delta_text = f"INR {round(abs(delta)):,} lower"

            suggestions.append(
                ConstraintRecoverySuggestion(
                    suggestion_id=f"REC-{candidate.constraint_id}-{index}",
                    changed_constraint=candidate.constraint_id,
                    original_value=self._format_constraint_value(candidate.constraint_id, candidate.original_value),
                    proposed_value=self._format_constraint_value(candidate.constraint_id, candidate.proposed_value),
                    relaxation_type=candidate.relaxation_type,
                    affected_scope=self._format_affected_scope(diagnostic, candidate.affected_scope),
                    diagnostic=diagnostic,
                    eligible_option_count=eligible_count,
                    candidate_recovery_ratio=round(
                        eligible_count / max(1, original_outcome.total_candidates), 4
                    ),
                    best_option_id=best_id,
                    estimated_total=best_cost,
                    score=best_score,
                    fit=best_fit,
                    proposed_preferences=proposed_preferences,
                    what_changed=(
                        f"{self._constraint_label(candidate.constraint_id)} changed from "
                        f"{self._format_constraint_value(candidate.constraint_id, candidate.original_value)} "
                        f"to {self._format_constraint_value(candidate.constraint_id, candidate.proposed_value)}."
                    ),
                    why_it_helps=(
                        f"{eligible_count} option(s) become eligible under this temporary relaxation."
                    ),
                    tradeoffs=[
                        "Original must-have requirement remains unchanged until you explicitly apply this change.",
                        f"Best eligible option under relaxation is {cost_delta_text} versus the original best baseline.",
                    ],
                    warning="RELAXATION - NOT YOUR ORIGINAL REQUIREMENTS",
                    deterministic_rank=index,
                )
            )

        recovery_status: ConstraintRecoveryStatus
        if suggestions:
            recovery_status = "RECOVERY_AVAILABLE"
        else:
            recovery_status = "NO_RECOVERY_FOUND"

        return ConstraintRecoveryResponse(
            original_request=request,
            original_outcome=original_outcome,
            recovery_status=recovery_status,
            suggestions=suggestions,
            metadata=ConstraintRecoveryMetadata(
                evaluated_suggestion_count=len(evaluated),
                returned_suggestion_count=len(suggestions),
                recovery_limit=request.recovery_limit,
                ordering_strategy=[
                    "smallest_relaxation_asc",
                    "eligible_candidates_desc",
                    "estimated_total_asc",
                    "score_desc",
                    "constraint_id_asc",
                ],
            ),
            source=self._resolve_source_mode(request.journey_kind, original),
            warnings=[],
        )

    def _evaluate_with_preferences(
        self,
        journey_kind: JourneyKind,
        request: ConstraintRecoveryRequest,
        override_preferences: TravelPreferenceProfile | None = None,
    ) -> ConstraintAwareTripPlanningResponse | ConstraintAwareMultiCityPlanningResponse:
        preferences = override_preferences or request.preference_profile

        if journey_kind == "SINGLE_TRIP":
            if request.base_request is None:
                raise ValueError("base_request is required for single-trip recovery evaluation.")
            return self._preference_service.plan_trip_with_preferences(
                request.base_request,
                preferences,
            )

        if request.multi_city_request is None:
            raise ValueError("multi_city_request is required for multi-city recovery evaluation.")
        return self._preference_service.plan_multi_city_with_preferences(
            request.multi_city_request,
            preferences,
        )

    def _build_original_outcome(
        self,
        journey_kind: JourneyKind,
        response: ConstraintAwareTripPlanningResponse | ConstraintAwareMultiCityPlanningResponse,
    ) -> ConstraintRecoveryOriginalOutcome:
        best_id, best_cost, best_score, best_fit = self._best_option_projection(
            journey_kind, response
        )
        return ConstraintRecoveryOriginalOutcome(
            journey_kind=journey_kind,
            total_candidates=response.summary.total_candidates,
            eligible_candidates=response.summary.eligible_candidates,
            filtered_out_candidates=response.summary.filtered_out_candidates,
            best_option_id=best_id,
            best_option_estimated_total=best_cost,
            best_option_score=best_score,
            best_option_fit=best_fit,
        )

    def _best_option_projection(
        self,
        journey_kind: JourneyKind,
        response: ConstraintAwareTripPlanningResponse | ConstraintAwareMultiCityPlanningResponse,
    ) -> tuple[str | None, float | None, int | None, str | None]:
        if journey_kind == "SINGLE_TRIP":
            single_response = cast(ConstraintAwareTripPlanningResponse, response)
            evaluated_rows = cast(
                list[ConstraintAwareTripOptionResult], single_response.evaluated_options
            )
            for row in evaluated_rows:
                if row.decision_fit.eligible:
                    option = next(
                        (
                            item
                            for item in single_response.planning.trip_options
                            if item.trip_option_id == row.trip_option_id
                        ),
                        None,
                    )
                    if option is None:
                        continue
                    return (
                        row.trip_option_id,
                        option.pricing_summary.estimated_trip_total,
                        row.decision_fit.score,
                        row.decision_fit.label,
                    )
            return None, None, None, None

        multi_response = cast(ConstraintAwareMultiCityPlanningResponse, response)
        evaluated_rows = cast(
            list[ConstraintAwareMultiCityOptionResult], multi_response.evaluated_options
        )
        for row in evaluated_rows:
            if row.decision_fit.eligible:
                option = next(
                    (
                        item
                        for item in multi_response.planning.trip_options
                        if item.multi_city_option_id == row.multi_city_option_id
                    ),
                    None,
                )
                if option is None:
                    continue
                return (
                    row.multi_city_option_id,
                    option.pricing_summary.estimated_trip_total,
                    row.decision_fit.score,
                    row.decision_fit.label,
                )
        return None, None, None, None

    def _generate_relaxation_candidates(
        self, profile: TravelPreferenceProfile
    ) -> list[_RelaxationCandidate]:
        hard = profile.hard_constraints
        candidates: list[_RelaxationCandidate] = []

        if hard.maximum_flight_stops is not None and hard.maximum_flight_stops < 3:
            proposed = hard.maximum_flight_stops + 1
            candidates.append(
                _RelaxationCandidate(
                    constraint_id="maximum_flight_stops",
                    original_value=float(hard.maximum_flight_stops),
                    proposed_value=float(proposed),
                    relaxation_type="INCREASE_MAX",
                    step_size=1.0,
                    affected_scope="Leg-level flights" if proposed > 1 else "Journey-wide flights",
                )
            )

        if hard.maximum_flight_duration_minutes is not None:
            proposed = min(hard.maximum_flight_duration_minutes + 120, hard.maximum_flight_duration_minutes + 180)
            candidates.append(
                _RelaxationCandidate(
                    constraint_id="maximum_flight_duration_minutes",
                    original_value=float(hard.maximum_flight_duration_minutes),
                    proposed_value=float(proposed),
                    relaxation_type="INCREASE_MAX",
                    step_size=120.0,
                    affected_scope="Leg-level flights",
                )
            )

        if hard.maximum_budget_inr is not None:
            proposed = hard.maximum_budget_inr + 5000
            candidates.append(
                _RelaxationCandidate(
                    constraint_id="maximum_budget_inr",
                    original_value=float(hard.maximum_budget_inr),
                    proposed_value=float(proposed),
                    relaxation_type="INCREASE_MAX",
                    step_size=5000.0,
                    affected_scope="Journey-wide",
                )
            )

        if hard.maximum_hotel_nightly_price is not None:
            proposed = hard.maximum_hotel_nightly_price + 1000
            candidates.append(
                _RelaxationCandidate(
                    constraint_id="maximum_hotel_nightly_price",
                    original_value=float(hard.maximum_hotel_nightly_price),
                    proposed_value=float(proposed),
                    relaxation_type="INCREASE_MAX",
                    step_size=1000.0,
                    affected_scope="Stay-level hotels",
                )
            )

        if hard.minimum_hotel_rating is not None and hard.minimum_hotel_rating > 1.0:
            proposed = max(1.0, hard.minimum_hotel_rating - 0.5)
            candidates.append(
                _RelaxationCandidate(
                    constraint_id="minimum_hotel_rating",
                    original_value=float(hard.minimum_hotel_rating),
                    proposed_value=float(proposed),
                    relaxation_type="DECREASE_MIN",
                    step_size=0.5,
                    affected_scope="Stay-level hotels",
                )
            )

        return sorted(
            candidates,
            key=lambda item: (item.step_size, item.constraint_id, item.proposed_value),
        )

    def _build_relaxed_profile(
        self,
        profile: TravelPreferenceProfile,
        candidate: _RelaxationCandidate,
    ) -> TravelPreferenceProfile:
        next_profile = profile.model_copy(deep=True)

        if candidate.constraint_id == "maximum_flight_stops":
            next_profile.hard_constraints.maximum_flight_stops = int(candidate.proposed_value)
        elif candidate.constraint_id == "maximum_flight_duration_minutes":
            next_profile.hard_constraints.maximum_flight_duration_minutes = int(candidate.proposed_value)
        elif candidate.constraint_id == "maximum_budget_inr":
            next_profile.hard_constraints.maximum_budget_inr = float(candidate.proposed_value)
        elif candidate.constraint_id == "maximum_hotel_nightly_price":
            next_profile.hard_constraints.maximum_hotel_nightly_price = float(candidate.proposed_value)
        elif candidate.constraint_id == "minimum_hotel_rating":
            next_profile.hard_constraints.minimum_hotel_rating = float(candidate.proposed_value)

        return next_profile

    def _resolve_best_option(
        self,
        journey_kind: JourneyKind,
        response: ConstraintAwareTripPlanningResponse | ConstraintAwareMultiCityPlanningResponse,
    ) -> TripOption | MultiCityTripOption | None:
        if journey_kind == "SINGLE_TRIP":
            single_response = cast(ConstraintAwareTripPlanningResponse, response)
            evaluated_rows = cast(
                list[ConstraintAwareTripOptionResult], single_response.evaluated_options
            )
            for row in evaluated_rows:
                if not row.decision_fit.eligible:
                    continue
                option = next(
                    (
                        item
                        for item in single_response.planning.trip_options
                        if item.trip_option_id == row.trip_option_id
                    ),
                    None,
                )
                if option is not None:
                    return option
            return None

        multi_response = cast(ConstraintAwareMultiCityPlanningResponse, response)
        evaluated_rows = cast(
            list[ConstraintAwareMultiCityOptionResult], multi_response.evaluated_options
        )
        for row in evaluated_rows:
            if not row.decision_fit.eligible:
                continue
            option = next(
                (
                    item
                    for item in multi_response.planning.trip_options
                    if item.multi_city_option_id == row.multi_city_option_id
                ),
                None,
            )
            if option is not None:
                return option
        return None

    def _build_recovery_diagnostic(
        self,
        candidate: _RelaxationCandidate,
        journey_kind: JourneyKind,
        best_option: TripOption | MultiCityTripOption | None,
    ) -> ConstraintRecoveryDiagnostic | None:
        if best_option is None:
            return ConstraintRecoveryDiagnostic(
                scope="UNKNOWN",
                constraint_type=candidate.constraint_id,
                required_value=self._clean_number(candidate.original_value),
            )

        required_value = self._clean_number(candidate.original_value)

        if candidate.constraint_id == "maximum_budget_inr":
            observed = self._clean_number(best_option.pricing_summary.estimated_trip_total)
            return ConstraintRecoveryDiagnostic(
                scope="JOURNEY_WIDE",
                constraint_type=candidate.constraint_id,
                metric="estimated_trip_total_inr",
                violation_direction="ABOVE_MAX",
                required_value=required_value,
                observed_value=observed,
            )

        if candidate.constraint_id == "maximum_flight_stops":
            if journey_kind == "SINGLE_TRIP":
                option = cast(TripOption, best_option)
                observed = option.flight.stops
                if observed <= int(candidate.original_value):
                    return ConstraintRecoveryDiagnostic(
                        scope="UNKNOWN",
                        constraint_type=candidate.constraint_id,
                        metric="stops",
                        violation_direction="UNKNOWN",
                        required_value=int(candidate.original_value),
                        observed_value=observed,
                        leg_sequence=1,
                        destination=option.flight.destination.city,
                    )
                return ConstraintRecoveryDiagnostic(
                    scope="FLIGHT_LEG",
                    constraint_type=candidate.constraint_id,
                    metric="stops",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    observed_value=observed,
                    leg_sequence=1,
                    destination=option.flight.destination.city,
                )

            option = cast(MultiCityTripOption, best_option)
            violating = [
                leg
                for leg in option.legs
                if leg.flight.stops > int(candidate.original_value)
            ]
            if len(violating) == 1:
                leg = violating[0]
                return ConstraintRecoveryDiagnostic(
                    scope="FLIGHT_LEG",
                    constraint_type=candidate.constraint_id,
                    metric="stops",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    observed_value=leg.flight.stops,
                    leg_sequence=leg.sequence,
                    destination=leg.flight.destination.city,
                )
            if len(violating) > 1:
                return ConstraintRecoveryDiagnostic(
                    scope="MULTIPLE_LEGS",
                    constraint_type=candidate.constraint_id,
                    metric="stops",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    affected_leg_sequences=sorted([leg.sequence for leg in violating]),
                )
            return ConstraintRecoveryDiagnostic(
                scope="UNKNOWN",
                constraint_type=candidate.constraint_id,
                metric="stops",
                violation_direction="UNKNOWN",
                required_value=int(candidate.original_value),
            )

        if candidate.constraint_id == "maximum_flight_duration_minutes":
            if journey_kind == "SINGLE_TRIP":
                option = cast(TripOption, best_option)
                observed = option.flight.duration_minutes
                if observed <= int(candidate.original_value):
                    return ConstraintRecoveryDiagnostic(
                        scope="UNKNOWN",
                        constraint_type=candidate.constraint_id,
                        metric="duration_minutes",
                        violation_direction="UNKNOWN",
                        required_value=int(candidate.original_value),
                        observed_value=observed,
                        leg_sequence=1,
                        destination=option.flight.destination.city,
                    )
                return ConstraintRecoveryDiagnostic(
                    scope="FLIGHT_LEG",
                    constraint_type=candidate.constraint_id,
                    metric="duration_minutes",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    observed_value=observed,
                    leg_sequence=1,
                    destination=option.flight.destination.city,
                )

            option = cast(MultiCityTripOption, best_option)
            violating = [
                leg
                for leg in option.legs
                if leg.flight.duration_minutes > int(candidate.original_value)
            ]
            if len(violating) == 1:
                leg = violating[0]
                return ConstraintRecoveryDiagnostic(
                    scope="FLIGHT_LEG",
                    constraint_type=candidate.constraint_id,
                    metric="duration_minutes",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    observed_value=leg.flight.duration_minutes,
                    leg_sequence=leg.sequence,
                    destination=leg.flight.destination.city,
                )
            if len(violating) > 1:
                return ConstraintRecoveryDiagnostic(
                    scope="MULTIPLE_LEGS",
                    constraint_type=candidate.constraint_id,
                    metric="duration_minutes",
                    violation_direction="ABOVE_MAX",
                    required_value=int(candidate.original_value),
                    affected_leg_sequences=sorted([leg.sequence for leg in violating]),
                )
            return ConstraintRecoveryDiagnostic(
                scope="UNKNOWN",
                constraint_type=candidate.constraint_id,
                metric="duration_minutes",
                violation_direction="UNKNOWN",
                required_value=int(candidate.original_value),
            )

        if candidate.constraint_id == "maximum_hotel_nightly_price":
            if journey_kind == "SINGLE_TRIP":
                option = cast(TripOption, best_option)
                observed = option.hotel.price.nightly_price
                if observed <= candidate.original_value:
                    return ConstraintRecoveryDiagnostic(
                        scope="UNKNOWN",
                        constraint_type=candidate.constraint_id,
                        metric="nightly_price_inr",
                        violation_direction="UNKNOWN",
                        required_value=required_value,
                        observed_value=self._clean_number(observed),
                        stay_sequence=1,
                        destination=option.stay_summary.city,
                    )
                return ConstraintRecoveryDiagnostic(
                    scope="STAY",
                    constraint_type=candidate.constraint_id,
                    metric="nightly_price_inr",
                    violation_direction="ABOVE_MAX",
                    required_value=required_value,
                    observed_value=self._clean_number(observed),
                    stay_sequence=1,
                    destination=option.stay_summary.city,
                )

            option = cast(MultiCityTripOption, best_option)
            violating = [
                stay
                for stay in option.stays
                if stay.hotel.price.nightly_price > candidate.original_value
            ]
            if len(violating) == 1:
                stay = violating[0]
                return ConstraintRecoveryDiagnostic(
                    scope="STAY",
                    constraint_type=candidate.constraint_id,
                    metric="nightly_price_inr",
                    violation_direction="ABOVE_MAX",
                    required_value=required_value,
                    observed_value=self._clean_number(stay.hotel.price.nightly_price),
                    stay_sequence=stay.sequence,
                    destination=stay.destination_city,
                )
            if len(violating) > 1:
                return ConstraintRecoveryDiagnostic(
                    scope="MULTIPLE_STAYS",
                    constraint_type=candidate.constraint_id,
                    metric="nightly_price_inr",
                    violation_direction="ABOVE_MAX",
                    required_value=required_value,
                    affected_stay_sequences=sorted([stay.sequence for stay in violating]),
                )
            return ConstraintRecoveryDiagnostic(
                scope="UNKNOWN",
                constraint_type=candidate.constraint_id,
                metric="nightly_price_inr",
                violation_direction="UNKNOWN",
                required_value=required_value,
            )

        if candidate.constraint_id == "minimum_hotel_rating":
            if journey_kind == "SINGLE_TRIP":
                option = cast(TripOption, best_option)
                observed = option.hotel.demo_rating
                if observed >= candidate.original_value:
                    return ConstraintRecoveryDiagnostic(
                        scope="UNKNOWN",
                        constraint_type=candidate.constraint_id,
                        metric="hotel_rating",
                        violation_direction="UNKNOWN",
                        required_value=required_value,
                        observed_value=self._clean_number(observed),
                        stay_sequence=1,
                        destination=option.stay_summary.city,
                    )
                return ConstraintRecoveryDiagnostic(
                    scope="STAY",
                    constraint_type=candidate.constraint_id,
                    metric="hotel_rating",
                    violation_direction="BELOW_MIN",
                    required_value=required_value,
                    observed_value=self._clean_number(observed),
                    stay_sequence=1,
                    destination=option.stay_summary.city,
                )

            option = cast(MultiCityTripOption, best_option)
            violating = [
                stay for stay in option.stays if stay.hotel.demo_rating < candidate.original_value
            ]
            if len(violating) == 1:
                stay = violating[0]
                return ConstraintRecoveryDiagnostic(
                    scope="STAY",
                    constraint_type=candidate.constraint_id,
                    metric="hotel_rating",
                    violation_direction="BELOW_MIN",
                    required_value=required_value,
                    observed_value=self._clean_number(stay.hotel.demo_rating),
                    stay_sequence=stay.sequence,
                    destination=stay.destination_city,
                )
            if len(violating) > 1:
                return ConstraintRecoveryDiagnostic(
                    scope="MULTIPLE_STAYS",
                    constraint_type=candidate.constraint_id,
                    metric="hotel_rating",
                    violation_direction="BELOW_MIN",
                    required_value=required_value,
                    affected_stay_sequences=sorted([stay.sequence for stay in violating]),
                )
            return ConstraintRecoveryDiagnostic(
                scope="UNKNOWN",
                constraint_type=candidate.constraint_id,
                metric="hotel_rating",
                violation_direction="UNKNOWN",
                required_value=required_value,
            )

        return ConstraintRecoveryDiagnostic(
            scope="UNKNOWN",
            constraint_type=candidate.constraint_id,
            required_value=required_value,
        )

    @staticmethod
    def _clean_number(value: float) -> float | int:
        whole = int(value)
        if float(whole) == float(value):
            return whole
        return round(value, 2)

    @staticmethod
    def _format_affected_scope(
        diagnostic: ConstraintRecoveryDiagnostic | None,
        fallback: str,
    ) -> str:
        if diagnostic is None:
            return fallback
        if diagnostic.scope == "JOURNEY_WIDE":
            return "Journey-wide"
        if diagnostic.scope == "FLIGHT_LEG" and diagnostic.leg_sequence is not None:
            return f"Leg {diagnostic.leg_sequence}"
        if diagnostic.scope == "STAY" and diagnostic.stay_sequence is not None:
            if diagnostic.destination:
                return f"Stay {diagnostic.stay_sequence} - {diagnostic.destination}"
            return f"Stay {diagnostic.stay_sequence}"
        if diagnostic.scope == "MULTIPLE_LEGS" and diagnostic.affected_leg_sequences:
            values = ", ".join(str(item) for item in diagnostic.affected_leg_sequences)
            return f"Legs {values}"
        if diagnostic.scope == "MULTIPLE_STAYS" and diagnostic.affected_stay_sequences:
            values = ", ".join(str(item) for item in diagnostic.affected_stay_sequences)
            return f"Stays {values}"
        if diagnostic.scope == "LEG_WIDE":
            return "Leg-wide"
        if diagnostic.scope == "UNKNOWN":
            return "Journey-wide"
        return fallback

    @staticmethod
    def _constraint_label(constraint_id: str) -> str:
        labels = {
            "maximum_flight_stops": "Maximum stops",
            "maximum_flight_duration_minutes": "Maximum flight duration",
            "maximum_budget_inr": "Maximum budget",
            "maximum_hotel_nightly_price": "Maximum hotel nightly price",
            "minimum_hotel_rating": "Minimum hotel rating",
        }
        return labels.get(constraint_id, constraint_id)

    @staticmethod
    def _format_constraint_value(constraint_id: str, value: float) -> str:
        if constraint_id == "maximum_budget_inr":
            return f"INR {round(value):,}"
        if constraint_id == "maximum_hotel_nightly_price":
            return f"INR {round(value):,}"
        if constraint_id == "maximum_flight_duration_minutes":
            return f"{int(value)} minutes"
        if constraint_id == "minimum_hotel_rating":
            return f"{value:.1f}"
        return str(int(value))

    @staticmethod
    def _resolve_source_mode(
        journey_kind: JourneyKind,
        response: ConstraintAwareTripPlanningResponse | ConstraintAwareMultiCityPlanningResponse,
    ) -> TripSourceMode:
        if journey_kind == "SINGLE_TRIP":
            return cast(TripSourceMode, response.planning.source.source_mode)
        return cast(TripSourceMode, response.planning.source.source_mode)

