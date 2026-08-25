"""Deterministic BUILD-14 preference and hard-constraint evaluation service."""

from dataclasses import dataclass
from math import isclose
from typing import Iterable, Literal

from app.models.trips import (
    AvoidPenaltyResult,
    AvoidPreferenceRule,
    ConstraintAwareDecisionFit,
    ConstraintAwareMultiCityOptionResult,
    ConstraintAwareMultiCityPlanningResponse,
    ConstraintAwareSummary,
    ConstraintAwareTripOptionResult,
    ConstraintAwareTripPlanningResponse,
    HardConstraintResult,
    MultiCityTripOption,
    MultiCityTripRequest,
    PreferenceImportance,
    PreferenceMatchResult,
    SoftPreferenceRule,
    TravelPreferenceProfile,
    TripOption,
    TripPlanningRequest,
    TripFitLabel,
)
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.application.trip_planning_service import TripPlanningService


ImportanceWeight = {"LOW": 1.0, "MEDIUM": 2.0, "HIGH": 3.0}


@dataclass
class OptionMetrics:
    option_id: str
    total_cost: float | None
    flight_total: float | None
    hotel_total: float | None
    total_stops: int | None
    max_leg_stops: int | None
    total_flight_duration: int | None
    max_leg_duration: int | None
    hotel_nightly: float | None
    hotel_rating: float | None
    location_distance: float | None
    has_overnight_flight: bool | None
    fit_label: TripFitLabel


class ConstraintAwarePlanningService:
    """Composes canonical planning services with deterministic preference evaluation."""

    def __init__(
        self,
        trip_planning_service: TripPlanningService,
        multi_city_planning_service: MultiCityPlanningService,
    ) -> None:
        self._trip_planning_service = trip_planning_service
        self._multi_city_planning_service = multi_city_planning_service

    def plan_trip_with_preferences(
        self,
        request: TripPlanningRequest,
        preferences: TravelPreferenceProfile,
    ) -> ConstraintAwareTripPlanningResponse:
        planning = self._trip_planning_service.plan_trip(request)
        evaluations, ranked_ids, warnings, summary = self._evaluate_options(
            options=planning.trip_options,
            metrics=[self._single_trip_metrics(item) for item in planning.trip_options],
            preferences=preferences,
            planning_status=planning.planning_status,
            priority_fallback="BALANCED",
            option_kind="SINGLE_TRIP",
        )

        return ConstraintAwareTripPlanningResponse(
            request=request,
            preferences=preferences,
            planning=planning,
            ranked_option_ids=ranked_ids,
            evaluated_options=[
                ConstraintAwareTripOptionResult(
                    trip_option_id=ranked_ids[index],
                    ranking_position=index + 1,
                    decision_fit=item,
                )
                for index, item in enumerate(evaluations)
            ],
            warnings=warnings,
            summary=summary,
        )

    def plan_multi_city_with_preferences(
        self,
        request: MultiCityTripRequest,
        preferences: TravelPreferenceProfile,
    ) -> ConstraintAwareMultiCityPlanningResponse:
        planning = self._multi_city_planning_service.plan_journey(request)
        evaluations, ranked_ids, warnings, summary = self._evaluate_options(
            options=planning.trip_options,
            metrics=[self._multi_city_metrics(item) for item in planning.trip_options],
            preferences=preferences,
            planning_status=planning.planning_status,
            priority_fallback=request.priority,
            option_kind="MULTI_CITY",
        )

        return ConstraintAwareMultiCityPlanningResponse(
            request=request,
            preferences=preferences,
            planning=planning,
            ranked_option_ids=ranked_ids,
            evaluated_options=[
                ConstraintAwareMultiCityOptionResult(
                    multi_city_option_id=ranked_ids[index],
                    ranking_position=index + 1,
                    decision_fit=item,
                )
                for index, item in enumerate(evaluations)
            ],
            warnings=warnings,
            summary=summary,
        )

    def _evaluate_options(
        self,
        options: list[TripOption] | list[MultiCityTripOption],
        metrics: list[OptionMetrics],
        preferences: TravelPreferenceProfile,
        planning_status: str,
        priority_fallback: str,
        option_kind: Literal["SINGLE_TRIP", "MULTI_CITY"],
    ) -> tuple[list[ConstraintAwareDecisionFit], list[str], list[str], ConstraintAwareSummary]:
        ranges = self._build_ranges(metrics)
        warnings: list[str] = []

        fits: list[ConstraintAwareDecisionFit] = []
        for row in metrics:
            hard_results = self._hard_constraint_results(row, preferences, option_kind)
            eligible = all(item.satisfied for item in hard_results)
            preference_matches = [
                self._soft_preference_result(row, item, ranges) for item in preferences.soft_preferences
            ]
            avoid_penalties = [
                self._avoid_preference_result(row, item, ranges) for item in preferences.avoid_preferences
            ]

            unavailable = [
                item.label
                for item in preference_matches
                if item.status == "UNAVAILABLE"
            ]
            matched = [
                item.label
                for item in preference_matches
                if item.status in {"MATCHED", "PARTIAL"}
            ]
            missed = [
                item.label
                for item in preference_matches
                if item.status == "NOT_MATCHED"
            ]

            score = self._score(row, preferences, preference_matches, avoid_penalties, eligible, priority_fallback)
            tradeoffs = self._tradeoffs(row, ranges, option_kind)

            summary_bits: list[str] = []
            if eligible:
                summary_bits.append("Meets your required constraints")
            else:
                summary_bits.append("Violates one or more required constraints")
            if matched:
                summary_bits.append(f"Matches {len(matched)} preference(s)")
            if missed:
                summary_bits.append(f"Misses {len(missed)} preference(s)")

            fits.append(
                ConstraintAwareDecisionFit(
                    score=score,
                    label=row.fit_label,
                    eligible=eligible,
                    match_summary=". ".join(summary_bits) + ".",
                    matched_preferences=matched,
                    missed_preferences=missed,
                    unavailable_preferences=unavailable,
                    tradeoffs=tradeoffs,
                    ranking_reasons=self._ranking_reasons(score, row, eligible, option_kind),
                    hard_constraints=hard_results,
                    preference_matches=preference_matches,
                    avoid_penalties=avoid_penalties,
                )
            )

        if len(fits) != len(options):
            raise ValueError("Evaluation cardinality mismatch.")

        indexed = list(enumerate(options))
        priority = preferences.priority or priority_fallback
        ranked_indexes = sorted(
            indexed,
            key=lambda item: self._ranking_key(
                fits[item[0]],
                metrics[item[0]],
                item[1],
                priority,
            ),
        )

        ranked_fits: list[ConstraintAwareDecisionFit] = []
        ranked_ids: list[str] = []
        for rank, (index, _option) in enumerate(ranked_indexes, start=1):
            ranked_fits.append(fits[index])
            ranked_ids.append(metrics[index].option_id)

        for idx in range(1, len(ranked_fits)):
            left = ranked_fits[idx - 1]
            right = ranked_fits[idx]
            if left.eligible == right.eligible and left.score == right.score:
                right.tie_break_reason = (
                    "Resolved by canonical cost and stable option id ordering."
                )

        eligible_count = sum(1 for item in ranked_fits if item.eligible)
        filtered_count = len(ranked_fits) - eligible_count
        elimination_reasons = self._summarize_eliminations(ranked_fits)
        if filtered_count == len(ranked_fits) and ranked_fits:
            warnings.append("No options currently satisfy all required constraints.")

        summary = ConstraintAwareSummary(
            total_candidates=len(options),
            eligible_candidates=eligible_count,
            filtered_out_candidates=filtered_count,
            planning_status=planning_status,
            message=(
                "No options currently satisfy all required constraints."
                if filtered_count == len(ranked_fits) and ranked_fits
                else "Constraint-aware ranking completed."
            ),
            elimination_reasons=elimination_reasons,
            relaxation_hints=self._build_relaxation_hints(metrics, preferences, ranked_fits),
        )

        return ranked_fits, ranked_ids, warnings, summary

    def _single_trip_metrics(self, option: TripOption) -> OptionMetrics:
        departure_hour = option.flight.departure_time.hour
        arrival_hour = option.flight.arrival_time.hour
        overnight = departure_hour >= 22 or arrival_hour <= 5

        return OptionMetrics(
            option_id=option.trip_option_id,
            total_cost=option.pricing_summary.estimated_trip_total,
            flight_total=option.pricing_summary.flight_total,
            hotel_total=option.pricing_summary.hotel_total,
            total_stops=option.flight.stops,
            max_leg_stops=option.flight.stops,
            total_flight_duration=option.flight.duration_minutes,
            max_leg_duration=option.flight.duration_minutes,
            hotel_nightly=option.hotel.price.nightly_price,
            hotel_rating=option.hotel.demo_rating,
            location_distance=option.hotel.location.distance_from_center_km,
            has_overnight_flight=overnight,
            fit_label=option.fit_summary.label,
        )

    def _multi_city_metrics(self, option: MultiCityTripOption) -> OptionMetrics:
        total_duration = sum(item.flight.duration_minutes for item in option.legs)
        max_duration = max((item.flight.duration_minutes for item in option.legs), default=0)
        total_stops = sum(item.flight.stops for item in option.legs)
        max_stops = max((item.flight.stops for item in option.legs), default=0)
        nightly_prices = [item.hotel.price.nightly_price for item in option.stays]
        ratings = [item.hotel.demo_rating for item in option.stays]
        distances = [item.hotel.location.distance_from_center_km for item in option.stays]
        overnight = any(
            leg.flight.departure_time.hour >= 22 or leg.flight.arrival_time.hour <= 5
            for leg in option.legs
        )

        return OptionMetrics(
            option_id=option.multi_city_option_id,
            total_cost=option.pricing_summary.estimated_trip_total,
            flight_total=option.pricing_summary.flight_total,
            hotel_total=option.pricing_summary.hotel_total,
            total_stops=total_stops,
            max_leg_stops=max_stops,
            total_flight_duration=total_duration,
            max_leg_duration=max_duration,
            hotel_nightly=(sum(nightly_prices) / len(nightly_prices)) if nightly_prices else None,
            hotel_rating=(sum(ratings) / len(ratings)) if ratings else None,
            location_distance=(sum(distances) / len(distances)) if distances else None,
            has_overnight_flight=overnight,
            fit_label=option.fit_summary.label,
        )

    def _build_ranges(self, metrics: Iterable[OptionMetrics]) -> dict[str, tuple[float, float]]:
        bucket: dict[str, list[float]] = {
            "total_cost": [],
            "total_stops": [],
            "total_flight_duration": [],
            "hotel_total": [],
            "hotel_rating": [],
            "location_distance": [],
        }
        for row in metrics:
            self._append(bucket["total_cost"], row.total_cost)
            self._append(bucket["total_stops"], self._as_float(row.total_stops))
            self._append(bucket["total_flight_duration"], self._as_float(row.total_flight_duration))
            self._append(bucket["hotel_total"], row.hotel_total)
            self._append(bucket["hotel_rating"], row.hotel_rating)
            self._append(bucket["location_distance"], row.location_distance)

        ranges: dict[str, tuple[float, float]] = {}
        for key, values in bucket.items():
            if values:
                ranges[key] = (min(values), max(values))
        return ranges

    def _hard_constraint_results(
        self,
        row: OptionMetrics,
        preferences: TravelPreferenceProfile,
        option_kind: Literal["SINGLE_TRIP", "MULTI_CITY"],
    ) -> list[HardConstraintResult]:
        constraints = preferences.hard_constraints
        results: list[HardConstraintResult] = []

        if constraints.maximum_budget_inr is not None:
            total = row.total_cost
            satisfied = total is not None and total <= constraints.maximum_budget_inr
            results.append(
                HardConstraintResult(
                    constraint_id="maximum_budget_inr",
                    label="Maximum budget",
                    satisfied=satisfied,
                    actual_value=f"INR {round(total or 0):,}",
                    requested_value=f"INR {round(constraints.maximum_budget_inr):,}",
                    explanation=(
                        f"Trip total INR {round(total or 0):,} is within your INR {round(constraints.maximum_budget_inr):,} limit."
                        if satisfied
                        else f"Trip total INR {round(total or 0):,} exceeds your INR {round(constraints.maximum_budget_inr):,} maximum."
                    ),
                )
            )

        if constraints.maximum_flight_stops is not None:
            stops = row.max_leg_stops
            satisfied = stops is not None and stops <= constraints.maximum_flight_stops
            label = "Maximum stops per leg" if option_kind == "MULTI_CITY" else "Maximum stops"
            results.append(
                HardConstraintResult(
                    constraint_id="maximum_flight_stops",
                    label=label,
                    satisfied=satisfied,
                    actual_value=str(stops if stops is not None else "N/A"),
                    requested_value=str(constraints.maximum_flight_stops),
                    explanation=(
                        f"Maximum {constraints.maximum_flight_stops} stop(s) requested; this option stays within that limit."
                        if satisfied
                        else f"This option includes a leg with {stops} stop(s), above your maximum of {constraints.maximum_flight_stops}."
                    ),
                )
            )

        if constraints.maximum_hotel_nightly_price is not None:
            nightly = row.hotel_nightly
            satisfied = nightly is not None and nightly <= constraints.maximum_hotel_nightly_price
            results.append(
                HardConstraintResult(
                    constraint_id="maximum_hotel_nightly_price",
                    label="Maximum hotel nightly price",
                    satisfied=satisfied,
                    actual_value=f"INR {round(nightly or 0):,}",
                    requested_value=f"INR {round(constraints.maximum_hotel_nightly_price):,}",
                    explanation=(
                        "Nightly hotel cost is within your required limit."
                        if satisfied
                        else "Nightly hotel cost exceeds your required limit."
                    ),
                )
            )

        if constraints.minimum_hotel_rating is not None:
            rating = row.hotel_rating
            satisfied = rating is not None and rating >= constraints.minimum_hotel_rating
            results.append(
                HardConstraintResult(
                    constraint_id="minimum_hotel_rating",
                    label="Minimum hotel rating",
                    satisfied=satisfied,
                    actual_value=f"{rating:.1f}" if rating is not None else "Unavailable",
                    requested_value=f"{constraints.minimum_hotel_rating:.1f}",
                    explanation=(
                        "Hotel rating satisfies your minimum requirement."
                        if satisfied
                        else "Hotel rating is below your required minimum."
                    ),
                )
            )

        if constraints.maximum_flight_duration_minutes is not None:
            duration = row.max_leg_duration
            satisfied = duration is not None and duration <= constraints.maximum_flight_duration_minutes
            results.append(
                HardConstraintResult(
                    constraint_id="maximum_flight_duration_minutes",
                    label="Maximum flight duration",
                    satisfied=satisfied,
                    actual_value=f"{duration if duration is not None else 'N/A'} minutes",
                    requested_value=f"{constraints.maximum_flight_duration_minutes} minutes",
                    explanation=(
                        "Flight duration stays within your required limit."
                        if satisfied
                        else "At least one flight exceeds your required duration limit."
                    ),
                )
            )

        if constraints.maximum_rooms is not None and row.hotel_nightly is not None:
            # Room count is modeled on request/stay side and reflected in computed hotel pricing.
            results.append(
                HardConstraintResult(
                    constraint_id="maximum_rooms",
                    label="Maximum rooms",
                    satisfied=True,
                    actual_value="Applied via request",
                    requested_value=str(constraints.maximum_rooms),
                    explanation="Room limit is enforced by planner request validation.",
                )
            )

        return results

    def _soft_preference_result(
        self,
        row: OptionMetrics,
        preference: SoftPreferenceRule,
        ranges: dict[str, tuple[float, float]],
    ) -> PreferenceMatchResult:
        weight = ImportanceWeight[preference.importance]

        if preference.preference_id == "LOWER_TOTAL_COST":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Lower total cost",
                "total_cost",
                row.total_cost,
                lower_is_better=True,
            )
        if preference.preference_id == "FEWER_STOPS":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Fewer stops",
                "total_stops",
                self._as_float(row.total_stops),
                lower_is_better=True,
            )
        if preference.preference_id == "SHORTER_FLIGHT":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Shorter flight duration",
                "total_flight_duration",
                self._as_float(row.total_flight_duration),
                lower_is_better=True,
            )
        if preference.preference_id == "LOWER_HOTEL_COST":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Lower hotel cost",
                "hotel_total",
                row.hotel_total,
                lower_is_better=True,
            )
        if preference.preference_id == "HIGHER_HOTEL_RATING":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Higher hotel rating",
                "hotel_rating",
                row.hotel_rating,
                lower_is_better=False,
            )
        if preference.preference_id == "BETTER_LOCATION":
            return self._metric_preference_result(
                row,
                preference,
                weight,
                ranges,
                "Better hotel location",
                "location_distance",
                row.location_distance,
                lower_is_better=True,
            )

        if preference.preference_id in {"BEST_VALUE", "COMFORT", "BALANCED_TRIP"}:
            target = {
                "BEST_VALUE": "VALUE",
                "COMFORT": "COMFORT",
                "BALANCED_TRIP": "BALANCED",
            }[preference.preference_id]
            matched = row.fit_label == target
            contribution = round((10.0 * weight) if matched else 2.0 * weight, 2)
            status = "MATCHED" if matched else "NOT_MATCHED"
            return PreferenceMatchResult(
                preference_id=preference.preference_id,
                label=preference.preference_id.replace("_", " ").title(),
                status=status,
                contribution=contribution,
                explanation=(
                    f"This option aligns with {target.lower()} fit." if matched else f"This option is tagged {row.fit_label.lower()}, not {target.lower()}."
                ),
            )

        return PreferenceMatchResult(
            preference_id=preference.preference_id,
            label=preference.preference_id.replace("_", " ").title(),
            status="UNAVAILABLE",
            contribution=0,
            explanation="This preference is unavailable for the current candidate set.",
        )

    def _avoid_preference_result(
        self,
        row: OptionMetrics,
        preference: AvoidPreferenceRule,
        ranges: dict[str, tuple[float, float]],
    ) -> AvoidPenaltyResult:
        weight = ImportanceWeight[preference.importance]

        if preference.preference_id == "AVOID_STOPS":
            level = self._normalize_metric(
                self._as_float(row.total_stops), ranges.get("total_stops"), lower_is_better=False
            )
            penalty = round(level * weight * 8, 2)
            stops = row.total_stops if row.total_stops is not None else "N/A"
            return AvoidPenaltyResult(
                preference_id=preference.preference_id,
                label="Avoid stops",
                penalty=penalty,
                explanation=f"Includes {stops} stop(s), which conflicts with your preference to avoid stops.",
            )

        if preference.preference_id == "AVOID_LONG_FLIGHTS":
            level = self._normalize_metric(
                self._as_float(row.total_flight_duration),
                ranges.get("total_flight_duration"),
                lower_is_better=False,
            )
            penalty = round(level * weight * 8, 2)
            return AvoidPenaltyResult(
                preference_id=preference.preference_id,
                label="Avoid long flights",
                penalty=penalty,
                explanation="Longer total flight duration conflicts with your avoid preference.",
            )

        if preference.preference_id == "AVOID_EXPENSIVE_HOTELS":
            level = self._normalize_metric(row.hotel_total, ranges.get("hotel_total"), lower_is_better=False)
            penalty = round(level * weight * 8, 2)
            return AvoidPenaltyResult(
                preference_id=preference.preference_id,
                label="Avoid expensive hotels",
                penalty=penalty,
                explanation="Higher hotel cost conflicts with your avoid preference.",
            )

        if preference.preference_id == "AVOID_LOW_RATED_HOTELS":
            level = self._normalize_metric(row.hotel_rating, ranges.get("hotel_rating"), lower_is_better=True)
            penalty = round(level * weight * 8, 2)
            return AvoidPenaltyResult(
                preference_id=preference.preference_id,
                label="Avoid low-rated hotels",
                penalty=penalty,
                explanation="Lower hotel rating conflicts with your avoid preference.",
            )

        if preference.preference_id == "AVOID_OVERNIGHT_FLIGHTS":
            overnight = row.has_overnight_flight is True
            penalty = round(weight * 8 if overnight else 0, 2)
            return AvoidPenaltyResult(
                preference_id=preference.preference_id,
                label="Avoid overnight flights",
                penalty=penalty,
                explanation=(
                    "Contains an overnight flight segment."
                    if overnight
                    else "No overnight flight segments detected."
                ),
            )

        return AvoidPenaltyResult(
            preference_id=preference.preference_id,
            label=preference.preference_id.replace("_", " ").title(),
            penalty=0,
            explanation="No avoid-penalty rule available.",
        )

    def _metric_preference_result(
        self,
        row: OptionMetrics,
        preference: SoftPreferenceRule,
        weight: float,
        ranges: dict[str, tuple[float, float]],
        label: str,
        range_key: str,
        value: float | None,
        lower_is_better: bool,
    ) -> PreferenceMatchResult:
        normalized = self._normalize_metric(value, ranges.get(range_key), lower_is_better)
        if normalized is None:
            return PreferenceMatchResult(
                preference_id=preference.preference_id,
                label=label,
                status="UNAVAILABLE",
                contribution=0,
                explanation=f"{label} preference could not be evaluated for this option.",
            )

        contribution = round(normalized * weight * 10, 2)
        if normalized >= 0.75:
            status = "MATCHED"
        elif normalized >= 0.4:
            status = "PARTIAL"
        else:
            status = "NOT_MATCHED"

        return PreferenceMatchResult(
            preference_id=preference.preference_id,
            label=label,
            status=status,
            contribution=contribution,
            explanation=self._metric_explanation(label, value, normalized, lower_is_better),
        )

    def _score(
        self,
        row: OptionMetrics,
        preferences: TravelPreferenceProfile,
        preference_matches: list[PreferenceMatchResult],
        avoid_penalties: list[AvoidPenaltyResult],
        eligible: bool,
        priority_fallback: str,
    ) -> int:
        if not eligible:
            return 0

        bonus = sum(item.contribution for item in preference_matches)
        penalty = sum(item.penalty for item in avoid_penalties)
        priority = preferences.priority or priority_fallback
        priority_bonus = self._priority_bonus(priority, row.fit_label)

        raw_score = 40 + bonus - penalty + priority_bonus
        if raw_score < 0:
            raw_score = 0
        if raw_score > 100:
            raw_score = 100
        return int(round(raw_score))

    def _priority_bonus(self, priority: str, fit_label: TripFitLabel) -> float:
        if priority == "LOWEST_COST":
            return 6.0
        if priority == "COMFORT" and fit_label == "COMFORT":
            return 10.0
        if priority == "BEST_VALUE" and fit_label == "VALUE":
            return 10.0
        if priority == "BALANCED" and fit_label == "BALANCED":
            return 8.0
        return 4.0

    def _ranking_key(
        self,
        fit: ConstraintAwareDecisionFit,
        metric: OptionMetrics,
        option: TripOption | MultiCityTripOption,
        priority: str,
    ) -> tuple:
        priority_weight = {
            "LOWEST_COST": 0,
            "BALANCED": 1,
            "COMFORT": 2,
            "BEST_VALUE": 3,
        }.get(priority, 1)
        fit_bias = {
            "VALUE": 0,
            "BALANCED": 0,
            "COMFORT": 0,
        }
        if priority == "COMFORT":
            fit_bias["COMFORT"] = -1
        if priority == "BEST_VALUE":
            fit_bias["VALUE"] = -1
        if priority == "BALANCED":
            fit_bias["BALANCED"] = -1

        option_id = metric.option_id
        return (
            0 if fit.eligible else 1,
            -fit.score,
            priority_weight + fit_bias[metric.fit_label],
            metric.total_cost if metric.total_cost is not None else float("inf"),
            option_id,
        )

    def _ranking_reasons(
        self,
        score: int,
        row: OptionMetrics,
        eligible: bool,
        option_kind: Literal["SINGLE_TRIP", "MULTI_CITY"],
    ) -> list[str]:
        if not eligible:
            return ["Excluded from eligible ranking due to hard-constraint violations."]

        reasons = [f"Preference score {score}/100"]
        if row.total_cost is not None:
            reasons.append(f"Estimated total INR {round(row.total_cost):,}")
        if option_kind == "MULTI_CITY" and row.max_leg_stops is not None:
            reasons.append(f"Max {row.max_leg_stops} stop(s) on any leg")
        return reasons

    def _tradeoffs(
        self,
        row: OptionMetrics,
        ranges: dict[str, tuple[float, float]],
        option_kind: Literal["SINGLE_TRIP", "MULTI_CITY"],
    ) -> list[str]:
        tradeoffs: list[str] = []

        if row.total_cost is not None and "total_cost" in ranges:
            min_cost, _ = ranges["total_cost"]
            delta = row.total_cost - min_cost
            if delta > 0:
                tradeoffs.append(
                    f"Costs INR {round(delta):,} more than the lowest-cost option in this result set."
                )

        if row.total_stops and row.total_stops > 0:
            tradeoffs.append(
                f"Includes {row.total_stops} stop(s), which may reduce convenience."
            )

        if option_kind == "MULTI_CITY" and row.max_leg_stops and row.max_leg_stops > 1:
            tradeoffs.append(
                f"At least one leg has {row.max_leg_stops} stops, above typical comfort routing."
            )

        return tradeoffs

    def _summarize_eliminations(
        self, fits: list[ConstraintAwareDecisionFit]
    ) -> list[str]:
        tally: dict[str, int] = {}
        for fit in fits:
            if fit.eligible:
                continue
            for constraint in fit.hard_constraints:
                if not constraint.satisfied:
                    tally[constraint.label] = tally.get(constraint.label, 0) + 1

        return [
            f"{label}: {count} option(s)"
            for label, count in sorted(tally.items(), key=lambda item: item[0])
        ]

    def _build_relaxation_hints(
        self,
        metrics: list[OptionMetrics],
        preferences: TravelPreferenceProfile,
        fits: list[ConstraintAwareDecisionFit],
    ) -> list[str]:
        if not fits or any(item.eligible for item in fits):
            return []

        hints: list[str] = []
        budget = preferences.hard_constraints.maximum_budget_inr
        if budget is not None:
            totals = [item.total_cost for item in metrics if item.total_cost is not None]
            if totals:
                min_total = min(totals)
                if min_total > budget:
                    hints.append(
                        f"Smallest observed budget increase needed is INR {round(min_total - budget):,}."
                    )

        max_stops = preferences.hard_constraints.maximum_flight_stops
        if max_stops is not None:
            min_stops = min((item.max_leg_stops for item in metrics if item.max_leg_stops is not None), default=None)
            if min_stops is not None and min_stops > max_stops:
                hints.append(
                    f"All available options have at least {min_stops} stop(s) on one leg."
                )

        return hints


    def _metric_explanation(
        self,
        label: str,
        value: float | None,
        normalized: float,
        lower_is_better: bool,
    ) -> str:
        if value is None:
            return f"{label} data unavailable."
        if normalized >= 0.75:
            return f"{label} strongly matches your preference."
        if normalized >= 0.4:
            return f"{label} partially matches your preference."
        if lower_is_better:
            return f"{label} is higher than stronger matching options in this set."
        return f"{label} is lower than stronger matching options in this set."

    def _normalize_metric(
        self,
        value: float | None,
        range_values: tuple[float, float] | None,
        lower_is_better: bool,
    ) -> float | None:
        if value is None or range_values is None:
            return None

        low, high = range_values
        if isclose(high, low):
            return 0.5

        span = high - low
        if span <= 0:
            return 0.5

        if lower_is_better:
            normalized = (high - value) / span
        else:
            normalized = (value - low) / span

        if normalized < 0:
            return 0.0
        if normalized > 1:
            return 1.0
        return normalized

    @staticmethod
    def _append(bucket: list[float], value: float | None) -> None:
        if value is not None:
            bucket.append(value)

    @staticmethod
    def _as_float(value: int | None) -> float | None:
        if value is None:
            return None
        return float(value)

