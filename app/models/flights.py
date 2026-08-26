"""Canonical models for BUILD-04 flight discovery."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


SourceMode = Literal["DEMO", "LIVE", "SANDBOX"]
TripType = Literal["ONE_WAY", "ROUND_TRIP"]


class FlightSearchRequest(BaseModel):
    origin: str = Field(min_length=1, max_length=80)
    destination: str = Field(min_length=1, max_length=80)
    departure_date: date
    return_date: date | None = None
    travelers: int = Field(ge=1, le=9)
    trip_type: TripType = "ROUND_TRIP"

    @field_validator("origin", "destination", mode="before")
    @classmethod
    def trim_locations(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class NormalizedFlightSearchRequest(BaseModel):
    origin: str
    destination: str
    departure_date: date
    return_date: date | None = None
    travelers: int
    trip_type: TripType


class Airport(BaseModel):
    code: str
    city: str
    name: str


class Airline(BaseModel):
    code: str
    name: str


class Price(BaseModel):
    amount: float
    currency: str = "INR"


class FlightSegment(BaseModel):
    segment_id: str
    origin: Airport
    destination: Airport
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int
    stops: int = Field(ge=0)


class FlightFitHints(BaseModel):
    price_rank_hint: Literal["low", "mid", "high"]
    duration_minutes: int
    stops: int
    schedule_quality_hint: Literal["early", "midday", "late"]


class FlightOption(BaseModel):
    option_id: str
    airline: Airline
    flight_number: str
    origin: Airport
    destination: Airport
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int
    duration_text: str
    stops: int
    cabin_class: str = "Economy"
    baggage: str
    price: Price
    segments: list[FlightSegment] = Field(default_factory=list)
    fit_hints: FlightFitHints


class FlightSourceMetadata(BaseModel):
    source_mode: SourceMode
    provider_id: str
    provider_name: str
    retrieved_at: datetime | None = None


class FlightSearchMetadata(BaseModel):
    result_count: int
    sort_strategy: list[str]
    generated_at: datetime


class FlightSearchResponse(BaseModel):
    slice: Literal["BUILD-04_FLIGHT_DISCOVERY"] = "BUILD-04_FLIGHT_DISCOVERY"
    request: NormalizedFlightSearchRequest
    results: list[FlightOption] = Field(default_factory=list)
    metadata: FlightSearchMetadata
    source: FlightSourceMetadata
    warnings: list[str] = Field(default_factory=list)


class ProviderFlightSegment(BaseModel):
    segment_id: str
    origin_code: str
    destination_code: str
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int
    stops: int = Field(ge=0)


class ProviderFlightRecord(BaseModel):
    provider_option_id: str
    airline_code: str
    airline_name: str
    flight_number: str
    price_amount: float
    currency: str = "INR"
    cabin_class: str = "Economy"
    baggage: str
    segments: list[ProviderFlightSegment] = Field(default_factory=list)


class ProviderSearchResult(BaseModel):
    source_mode: SourceMode
    provider_id: str
    provider_name: str
    retrieved_at: datetime | None = None
    options: list[ProviderFlightRecord] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class ProviderFlightSearchRequest(BaseModel):
    origin: str
    destination: str
    departure_date: date
    return_date: date | None = None
    travelers: int
    trip_type: TripType


class FlightProviderError(Exception):
    """Signals a provider failure that should map to a user-safe API error."""


class FlightValidationError(Exception):
    """Carries deterministic validation messages from application service."""

    def __init__(self, details: list[dict[str, str]]) -> None:
        super().__init__("Flight search validation failed.")
        self.details = details


