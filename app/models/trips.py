"""Canonical models for BUILD-06 cross-domain trip planning."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models.flights import FlightOption, FlightSourceMetadata, SourceMode, TripType
from app.models.hotels import HotelOption, HotelSourceMetadata

TripSourceMode = Literal["DEMO", "LIVE", "MIXED", "UNKNOWN"]
DomainStatus = Literal["SUCCESS", "EMPTY", "VALIDATION_ERROR", "PROVIDER_ERROR"]
TripPlanningStatus = Literal["COMPLETE", "PARTIAL_SUCCESS", "EMPTY"]
TripFitLabel = Literal["VALUE", "BALANCED", "COMFORT"]
ScenarioPriority = Literal["LOWEST_COST", "BALANCED", "COMFORT"]
MultiCityPriority = Literal["LOWEST_COST", "BALANCED", "COMFORT", "BEST_VALUE"]
PreferenceImportance = Literal["LOW", "MEDIUM", "HIGH"]
PreferencePriority = Literal["LOWEST_COST", "BALANCED", "COMFORT", "BEST_VALUE"]
JourneyKind = Literal["SINGLE_TRIP", "MULTI_CITY"]
SoftPreferenceId = Literal[
    "LOWER_TOTAL_COST",
    "FEWER_STOPS",
    "SHORTER_FLIGHT",
    "LOWER_HOTEL_COST",
    "HIGHER_HOTEL_RATING",
    "BETTER_LOCATION",
    "BEST_VALUE",
    "COMFORT",
    "BALANCED_TRIP",
]
AvoidPreferenceId = Literal[
    "AVOID_STOPS",
    "AVOID_LONG_FLIGHTS",
    "AVOID_EXPENSIVE_HOTELS",
    "AVOID_LOW_RATED_HOTELS",
    "AVOID_OVERNIGHT_FLIGHTS",
]


class TripPlanningRequest(BaseModel):
    origin: str = Field(min_length=1, max_length=80)
    destination: str = Field(min_length=1, max_length=120)
    departure_date: date
    return_date: date
    travelers: int = Field(ge=1, le=9)
    rooms: int = Field(ge=1, le=4)
    trip_type: TripType = "ROUND_TRIP"
    destination_context: "TripDestinationContext | None" = None
    trip_intent: "TripPlanningIntent | None" = None

    @field_validator("origin", "destination", mode="before")
    @classmethod
    def trim_locations(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class MultiCityTravelLeg(BaseModel):
    sequence: int = Field(ge=1)
    origin: str = Field(min_length=1, max_length=80)
    destination: str = Field(min_length=1, max_length=120)
    departure_date: date

    @field_validator("origin", "destination", mode="before")
    @classmethod
    def trim_locations(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class MultiCityTripStay(BaseModel):
    sequence: int = Field(ge=1)
    destination: str = Field(min_length=1, max_length=120)
    check_in_date: date
    check_out_date: date
    travelers: int | None = Field(default=None, ge=1, le=9)
    rooms: int | None = Field(default=None, ge=1, le=4)

    @field_validator("destination", mode="before")
    @classmethod
    def trim_destination(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class MultiCityTripRequest(BaseModel):
    travelers: int = Field(ge=1, le=9)
    rooms: int = Field(ge=1, le=4)
    trip_type: TripType = "ONE_WAY"
    priority: MultiCityPriority = "BALANCED"
    budget_limit: float | None = Field(default=None, gt=0)
    legs: list[MultiCityTravelLeg] = Field(min_length=2, max_length=8)
    stays: list[MultiCityTripStay] = Field(min_length=1, max_length=8)


class NormalizedMultiCityTravelLeg(BaseModel):
    sequence: int
    origin: str
    destination: str
    departure_date: date
    origin_airport_code: str
    destination_airport_code: str
    destination_city: str


class NormalizedMultiCityTripStay(BaseModel):
    sequence: int
    destination: str
    destination_city: str
    check_in_date: date
    check_out_date: date
    travelers: int
    rooms: int


class NormalizedMultiCityTripRequest(BaseModel):
    travelers: int
    rooms: int
    trip_type: TripType
    priority: MultiCityPriority
    budget_limit: float | None = None
    legs: list[NormalizedMultiCityTravelLeg]
    stays: list[NormalizedMultiCityTripStay]


class NormalizedTripPlanningRequest(BaseModel):
    origin: str
    destination: str
    departure_date: date
    return_date: date
    travelers: int
    rooms: int
    trip_type: TripType
    origin_airport_code: str
    destination_airport_code: str
    destination_city: str
    destination_context: "TripDestinationContext | None" = None
    trip_intent: "TripPlanningIntent | None" = None


class TripDestinationContext(BaseModel):
    id: str | None = None
    name: str | None = None
    canonical_display_name: str | None = None
    city_or_locality: str | None = None
    region: str | None = None
    country: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    destination_type: str | None = None
    source: str | None = None
    source_id: str | None = None


class TripPlanningIntent(BaseModel):
    pace: Literal["RELAXED", "BALANCED", "PACKED"] | None = None
    interests: list[str] = Field(default_factory=list, max_length=8)
    must_include: list[str] = Field(default_factory=list, max_length=6)
    avoid: list[str] = Field(default_factory=list, max_length=6)

    @field_validator("interests", "must_include", "avoid", mode="before")
    @classmethod
    def normalize_intent_lines(cls, value: object) -> object:
        if not isinstance(value, list):
            return value
        normalized: list[str] = []
        seen: set[str] = set()
        for item in value:
            if not isinstance(item, str):
                continue
            text = " ".join(item.split()).strip()
            key = text.lower()
            if not text or key in seen:
                continue
            seen.add(key)
            normalized.append(text)
        return normalized


class TripSummary(BaseModel):
    route: str
    departure_date: date
    return_date: date
    nights: int
    travelers: int
    rooms: int


class TripPricingSummary(BaseModel):
    flight_total: float
    hotel_total: float
    estimated_trip_total: float
    currency: str = "INR"
    notes: list[str] = Field(default_factory=list)


class TripStaySummary(BaseModel):
    city: str
    nights: int
    check_in_date: date
    check_out_date: date


class TripFitSummary(BaseModel):
    label: TripFitLabel
    reasons: list[str] = Field(default_factory=list)


class TripOptionSource(BaseModel):
    flight_source: SourceMode
    hotel_source: SourceMode
    trip_source_mode: TripSourceMode


class TripOption(BaseModel):
    trip_option_id: str
    flight: FlightOption
    hotel: HotelOption
    stay_summary: TripStaySummary
    pricing_summary: TripPricingSummary
    fit_summary: TripFitSummary
    explanation: list[str] = Field(default_factory=list)
    source: TripOptionSource


class MultiCityJourneyLegOption(BaseModel):
    sequence: int
    origin_airport_code: str
    destination_airport_code: str
    departure_date: date
    flight: FlightOption


class MultiCityJourneyStayOption(BaseModel):
    sequence: int
    destination_city: str
    check_in_date: date
    check_out_date: date
    travelers: int
    rooms: int
    hotel: HotelOption


class MultiCityTripOption(BaseModel):
    multi_city_option_id: str
    route: str
    legs: list[MultiCityJourneyLegOption] = Field(default_factory=list)
    stays: list[MultiCityJourneyStayOption] = Field(default_factory=list)
    pricing_summary: TripPricingSummary
    fit_summary: TripFitSummary
    explanation: list[str] = Field(default_factory=list)
    source: TripOptionSource


class DomainOutcome(BaseModel):
    domain: Literal["flight", "hotel"]
    status: DomainStatus
    result_count: int
    message: str
    source_mode: SourceMode | None = None
    provider_id: str | None = None
    provider_name: str | None = None


class MultiCityDomainOutcome(BaseModel):
    scope: Literal["LEG", "STAY"]
    sequence: int
    domain: Literal["flight", "hotel"]
    status: DomainStatus
    result_count: int
    message: str
    source_mode: SourceMode | None = None
    provider_id: str | None = None
    provider_name: str | None = None


class TripPlanningMetadata(BaseModel):
    option_count: int
    option_limit: int
    ordering_strategy: list[str]
    combination_strategy: str
    generated_at: datetime


class TripPlanningSourceMetadata(BaseModel):
    source_mode: TripSourceMode
    flight_source: FlightSourceMetadata | None = None
    hotel_source: HotelSourceMetadata | None = None


class TripPlanningResponse(BaseModel):
    slice: Literal["BUILD-06_TRIP_PLANNING"] = "BUILD-06_TRIP_PLANNING"
    planning_status: TripPlanningStatus
    request: NormalizedTripPlanningRequest
    summary: TripSummary
    trip_options: list[TripOption] = Field(default_factory=list)
    metadata: TripPlanningMetadata
    source: TripPlanningSourceMetadata
    domain_outcomes: list[DomainOutcome]
    warnings: list[str] = Field(default_factory=list)


class MultiCityPlanningMetadata(BaseModel):
    option_count: int
    option_limit: int
    max_flights_per_leg: int
    max_hotels_per_stay: int
    ordering_strategy: list[str]
    combination_strategy: str
    generated_at: datetime


class MultiCityPlanningSourceMetadata(BaseModel):
    source_mode: TripSourceMode
    flight_source_modes: list[SourceMode] = Field(default_factory=list)
    hotel_source_modes: list[SourceMode] = Field(default_factory=list)


class MultiCityPlanningResponse(BaseModel):
    slice: Literal["BUILD-11_MULTI_CITY_PLANNING"] = "BUILD-11_MULTI_CITY_PLANNING"
    planning_status: TripPlanningStatus
    request: NormalizedMultiCityTripRequest
    trip_options: list[MultiCityTripOption] = Field(default_factory=list)
    metadata: MultiCityPlanningMetadata
    source: MultiCityPlanningSourceMetadata
    domain_outcomes: list[MultiCityDomainOutcome]
    can_generate_complete_journeys: bool
    warnings: list[str] = Field(default_factory=list)


class TripHardConstraints(BaseModel):
    maximum_budget_inr: float | None = Field(default=None, gt=0)
    maximum_flight_stops: int | None = Field(default=None, ge=0, le=3)
    maximum_hotel_nightly_price: float | None = Field(default=None, gt=0)
    minimum_hotel_rating: float | None = Field(default=None, ge=1, le=5)
    maximum_flight_duration_minutes: int | None = Field(default=None, gt=0)
    maximum_rooms: int | None = Field(default=None, ge=1, le=4)


class SoftPreferenceRule(BaseModel):
    preference_id: SoftPreferenceId
    importance: PreferenceImportance = "MEDIUM"


class AvoidPreferenceRule(BaseModel):
    preference_id: AvoidPreferenceId
    importance: PreferenceImportance = "MEDIUM"


class TravelPreferenceProfile(BaseModel):
    priority: PreferencePriority | None = None
    hard_constraints: TripHardConstraints = Field(default_factory=TripHardConstraints)
    soft_preferences: list[SoftPreferenceRule] = Field(default_factory=list, max_length=8)
    avoid_preferences: list[AvoidPreferenceRule] = Field(default_factory=list, max_length=6)

    @field_validator("soft_preferences")
    @classmethod
    def unique_soft_preferences(
        cls, value: list[SoftPreferenceRule]
    ) -> list[SoftPreferenceRule]:
        ids = [item.preference_id for item in value]
        if len(ids) != len(set(ids)):
            raise ValueError("Soft preferences must be unique.")
        return value

    @field_validator("avoid_preferences")
    @classmethod
    def unique_avoid_preferences(
        cls, value: list[AvoidPreferenceRule]
    ) -> list[AvoidPreferenceRule]:
        ids = [item.preference_id for item in value]
        if len(ids) != len(set(ids)):
            raise ValueError("Avoid preferences must be unique.")
        return value


class HardConstraintResult(BaseModel):
    constraint_id: str
    label: str
    satisfied: bool
    actual_value: str
    requested_value: str
    explanation: str


class PreferenceMatchResult(BaseModel):
    preference_id: str
    label: str
    status: Literal["MATCHED", "PARTIAL", "NOT_MATCHED", "UNAVAILABLE"]
    contribution: float
    explanation: str


class AvoidPenaltyResult(BaseModel):
    preference_id: str
    label: str
    penalty: float
    explanation: str


class ConstraintAwareDecisionFit(BaseModel):
    score: int
    label: TripFitLabel
    eligible: bool
    match_summary: str
    matched_preferences: list[str] = Field(default_factory=list)
    missed_preferences: list[str] = Field(default_factory=list)
    unavailable_preferences: list[str] = Field(default_factory=list)
    tradeoffs: list[str] = Field(default_factory=list)
    ranking_reasons: list[str] = Field(default_factory=list)
    hard_constraints: list[HardConstraintResult] = Field(default_factory=list)
    preference_matches: list[PreferenceMatchResult] = Field(default_factory=list)
    avoid_penalties: list[AvoidPenaltyResult] = Field(default_factory=list)
    tie_break_reason: str | None = None


class ConstraintAwareSummary(BaseModel):
    total_candidates: int
    eligible_candidates: int
    filtered_out_candidates: int
    planning_status: TripPlanningStatus
    message: str
    elimination_reasons: list[str] = Field(default_factory=list)
    relaxation_hints: list[str] = Field(default_factory=list)


ConstraintRecoveryStatus = Literal[
    "SUCCESS",
    "NO_RECOVERY_NEEDED",
    "NO_RECOVERY_FOUND",
    "RECOVERY_AVAILABLE",
    "PARTIAL_SUCCESS",
    "VALIDATION_ERROR",
]

RecoveryImpactScope = Literal[
    "JOURNEY_WIDE",
    "LEG_WIDE",
    "FLIGHT_LEG",
    "STAY",
    "MULTIPLE_LEGS",
    "MULTIPLE_STAYS",
    "UNKNOWN",
]


class ConstraintRecoveryDiagnostic(BaseModel):
    scope: RecoveryImpactScope
    constraint_type: str
    metric: str | None = None
    violation_direction: Literal["ABOVE_MAX", "BELOW_MIN", "UNKNOWN"] = "UNKNOWN"
    required_value: float | int | None = None
    observed_value: float | int | None = None
    leg_sequence: int | None = None
    stay_sequence: int | None = None
    destination: str | None = None
    affected_leg_sequences: list[int] = Field(default_factory=list)
    affected_stay_sequences: list[int] = Field(default_factory=list)


class ConstraintRecoverySuggestion(BaseModel):
    suggestion_id: str
    changed_constraint: str
    original_value: str
    proposed_value: str
    relaxation_type: Literal["INCREASE_MAX", "DECREASE_MIN"]
    affected_scope: str
    diagnostic: ConstraintRecoveryDiagnostic | None = None
    eligible_option_count: int
    candidate_recovery_ratio: float
    best_option_id: str | None = None
    estimated_total: float | None = None
    score: int | None = None
    fit: TripFitLabel | None = None
    proposed_preferences: TravelPreferenceProfile
    what_changed: str
    why_it_helps: str
    tradeoffs: list[str] = Field(default_factory=list)
    warning: str
    deterministic_rank: int


class ConstraintRecoveryMetadata(BaseModel):
    evaluated_suggestion_count: int
    returned_suggestion_count: int
    recovery_limit: int
    ordering_strategy: list[str] = Field(default_factory=list)


class ConstraintRecoveryRequest(BaseModel):
    journey_kind: JourneyKind
    base_request: TripPlanningRequest | None = None
    multi_city_request: MultiCityTripRequest | None = None
    preference_profile: TravelPreferenceProfile
    candidate_limit: int = Field(default=3, ge=1, le=5)
    recovery_limit: int = Field(default=3, ge=1, le=5)

    @model_validator(mode="after")
    def request_shape_matches_journey_kind(self):
        if self.journey_kind == "SINGLE_TRIP":
            if self.base_request is None or self.multi_city_request is not None:
                raise ValueError(
                    "Single-trip recovery requires base_request and must not include multi_city_request."
                )
        if self.journey_kind == "MULTI_CITY":
            if self.multi_city_request is None or self.base_request is not None:
                raise ValueError(
                    "Multi-city recovery requires multi_city_request and must not include base_request."
                )
        return self


class ConstraintRecoveryOriginalOutcome(BaseModel):
    journey_kind: JourneyKind
    total_candidates: int
    eligible_candidates: int
    filtered_out_candidates: int
    best_option_id: str | None = None
    best_option_estimated_total: float | None = None
    best_option_score: int | None = None
    best_option_fit: TripFitLabel | None = None


class ConstraintRecoveryResponse(BaseModel):
    slice: Literal["BUILD-15_CONSTRAINT_RECOVERY"] = "BUILD-15_CONSTRAINT_RECOVERY"
    original_request: ConstraintRecoveryRequest
    original_outcome: ConstraintRecoveryOriginalOutcome
    recovery_status: ConstraintRecoveryStatus
    suggestions: list[ConstraintRecoverySuggestion] = Field(default_factory=list)
    metadata: ConstraintRecoveryMetadata
    source: TripSourceMode = "UNKNOWN"
    warnings: list[str] = Field(default_factory=list)


class ConstraintAwareTripPlanningRequest(BaseModel):
    trip_request: TripPlanningRequest
    preferences: TravelPreferenceProfile = Field(default_factory=TravelPreferenceProfile)


class ConstraintAwareTripOptionResult(BaseModel):
    trip_option_id: str
    ranking_position: int
    decision_fit: ConstraintAwareDecisionFit


class ConstraintAwareTripPlanningResponse(BaseModel):
    slice: Literal["BUILD-14_CONSTRAINT_AWARE_TRIP_PLANNING"] = (
        "BUILD-14_CONSTRAINT_AWARE_TRIP_PLANNING"
    )
    request: TripPlanningRequest
    preferences: TravelPreferenceProfile
    planning: TripPlanningResponse
    ranked_option_ids: list[str] = Field(default_factory=list)
    evaluated_options: list[ConstraintAwareTripOptionResult] = Field(default_factory=list)
    summary: ConstraintAwareSummary
    warnings: list[str] = Field(default_factory=list)


class ConstraintAwareMultiCityPlanningRequest(BaseModel):
    trip_request: MultiCityTripRequest
    preferences: TravelPreferenceProfile = Field(default_factory=TravelPreferenceProfile)


class ConstraintAwareMultiCityOptionResult(BaseModel):
    multi_city_option_id: str
    ranking_position: int
    decision_fit: ConstraintAwareDecisionFit


class ConstraintAwareMultiCityPlanningResponse(BaseModel):
    slice: Literal["BUILD-14_CONSTRAINT_AWARE_MULTI_CITY_PLANNING"] = (
        "BUILD-14_CONSTRAINT_AWARE_MULTI_CITY_PLANNING"
    )
    request: MultiCityTripRequest
    preferences: TravelPreferenceProfile
    planning: MultiCityPlanningResponse
    ranked_option_ids: list[str] = Field(default_factory=list)
    evaluated_options: list[ConstraintAwareMultiCityOptionResult] = Field(default_factory=list)
    summary: ConstraintAwareSummary
    warnings: list[str] = Field(default_factory=list)


class TripPlanningValidationError(Exception):
    """Carries deterministic validation messages from trip planning service."""

    def __init__(self, details: list[dict[str, str]]) -> None:
        super().__init__("Trip planning validation failed.")
        self.details = details


class TripPlanningExecutionError(Exception):
    """Signals full orchestration failure where no usable domain result exists."""


class MultiCityPlanningValidationError(Exception):
    """Carries deterministic validation messages from multi-city planning service."""

    def __init__(self, details: list[dict[str, str]]) -> None:
        super().__init__("Multi-city trip planning validation failed.")
        self.details = details


class MultiCityPlanningExecutionError(Exception):
    """Signals full orchestration failure where no usable multi-city domain result exists."""


class TripScenarioAdjustments(BaseModel):
    travelers: int | None = Field(default=None, ge=1, le=9)
    rooms: int | None = Field(default=None, ge=1, le=4)
    budget_limit: float | None = Field(default=None, gt=0)
    priority: ScenarioPriority = "BALANCED"


class TripScenarioRequest(BaseModel):
    base_request: TripPlanningRequest
    selected_option_ids: list[str] = Field(min_length=1, max_length=3)
    scenario: TripScenarioAdjustments

    @field_validator("selected_option_ids")
    @classmethod
    def unique_selected_ids(cls, value: list[str]) -> list[str]:
        normalized = [item.strip() for item in value if item.strip()]
        if len(normalized) != len(value):
            raise ValueError("Selected option ids must not be blank.")
        if len(set(normalized)) != len(normalized):
            raise ValueError("Selected option ids must be unique.")
        return normalized


class TripScenarioOptionDelta(BaseModel):
    trip_option_id: str
    original_rank: int
    adjusted_rank: int | None = None
    original_total: float
    adjusted_total: float | None = None
    absolute_total_change: float | None = None
    percent_total_change: float | None = None
    original_fit: TripFitLabel
    adjusted_fit: TripFitLabel | None = None
    changed: bool
    change_reasons: list[str] = Field(default_factory=list)


class TripScenarioDecisionSignals(BaseModel):
    lowest_total_option_id: str | None = None
    shortest_flight_option_id: str | None = None
    fewest_stops_option_id: str | None = None
    lowest_hotel_cost_option_id: str | None = None
    comfort_option_id: str | None = None


class TripScenarioResponse(BaseModel):
    slice: Literal["BUILD-07_TRIP_SCENARIO"] = "BUILD-07_TRIP_SCENARIO"
    scenario: TripScenarioAdjustments
    selected_option_ids: list[str]
    original: TripPlanningResponse
    adjusted: TripPlanningResponse
    option_deltas: list[TripScenarioOptionDelta]
    decision_signals: TripScenarioDecisionSignals
    warnings: list[str] = Field(default_factory=list)


class TripScenarioValidationError(Exception):
    """Carries deterministic validation messages from trip scenario service."""

    def __init__(self, details: list[dict[str, str]]) -> None:
        super().__init__("Trip scenario validation failed.")
        self.details = details


