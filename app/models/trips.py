"""Canonical models for BUILD-06 cross-domain trip planning."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.models.flights import FlightOption, FlightSourceMetadata, SourceMode, TripType
from app.models.hotels import HotelOption, HotelSourceMetadata

TripSourceMode = Literal["DEMO", "LIVE", "MIXED", "UNKNOWN"]
DomainStatus = Literal["SUCCESS", "EMPTY", "VALIDATION_ERROR", "PROVIDER_ERROR"]
TripPlanningStatus = Literal["COMPLETE", "PARTIAL_SUCCESS", "EMPTY"]
TripFitLabel = Literal["VALUE", "BALANCED", "COMFORT"]
ScenarioPriority = Literal["LOWEST_COST", "BALANCED", "COMFORT"]
MultiCityPriority = Literal["LOWEST_COST", "BALANCED", "COMFORT", "BEST_VALUE"]


class TripPlanningRequest(BaseModel):
    origin: str = Field(min_length=1, max_length=80)
    destination: str = Field(min_length=1, max_length=120)
    departure_date: date
    return_date: date
    travelers: int = Field(ge=1, le=9)
    rooms: int = Field(ge=1, le=4)
    trip_type: TripType = "ROUND_TRIP"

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


