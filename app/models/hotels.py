"""Canonical models for BUILD-05 hotel discovery."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.models.flights import SourceMode


class HotelSearchRequest(BaseModel):
    destination: str = Field(min_length=1, max_length=120)
    check_in_date: date
    check_out_date: date
    guests: int = Field(ge=1, le=8)
    rooms: int = Field(ge=1, le=4)

    @field_validator("destination", mode="before")
    @classmethod
    def trim_destination(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class NormalizedHotelSearchRequest(BaseModel):
    destination: str
    check_in_date: date
    check_out_date: date
    guests: int
    rooms: int


class HotelLocation(BaseModel):
    city: str
    area: str
    distance_from_center_km: float | None = None


class HotelPrice(BaseModel):
    nightly_price: float
    total_stay_price: float
    nights: int
    currency: str = "INR"


class HotelFitHints(BaseModel):
    value_hint: Literal["Good value", "Balanced value", "Premium stay"]
    location_convenience_hint: Literal[
        "Very convenient location", "Convenient location", "Out-of-center location"
    ]
    amenity_match_hint: Literal[
        "Amenity-rich stay", "Comfortable essentials", "Limited amenities"
    ]
    stay_value_hint: Literal[
        "Good for short stays", "Good for longer stays", "No long-stay benefit"
    ]


class HotelOption(BaseModel):
    option_id: str
    property_name: str
    category: str
    demo_rating: float
    room_type: str
    location: HotelLocation
    check_in_date: date
    check_out_date: date
    guests: int
    rooms: int
    max_guests_per_room: int
    amenities: list[str]
    price: HotelPrice
    fit_hints: HotelFitHints
    cancellation_summary: str | None = None
    source_url: str | None = None


class HotelSourceMetadata(BaseModel):
    source_mode: SourceMode
    provider_id: str
    provider_name: str
    retrieved_at: datetime | None = None


class HotelSearchMetadata(BaseModel):
    result_count: int
    sort_strategy: list[str]
    generated_at: datetime


class HotelSearchResponse(BaseModel):
    slice: Literal["BUILD-05_HOTEL_DISCOVERY"] = "BUILD-05_HOTEL_DISCOVERY"
    request: NormalizedHotelSearchRequest
    results: list[HotelOption] = Field(default_factory=list)
    metadata: HotelSearchMetadata
    source: HotelSourceMetadata
    warnings: list[str] = Field(default_factory=list)


class ProviderHotelRecord(BaseModel):
    provider_option_id: str
    property_name: str
    category: str
    demo_rating: float
    room_type: str
    area: str
    distance_from_center_km: float | None = None
    max_guests_per_room: int
    amenities: list[str]
    base_nightly_rate: float
    long_stay_discount_pct: float = 0.0
    currency: str = "INR"
    cancellation_summary: str | None = None
    source_url: str | None = None


class ProviderHotelSearchRequest(BaseModel):
    destination: str
    check_in_date: date
    check_out_date: date
    guests: int
    rooms: int


class ProviderHotelSearchResult(BaseModel):
    source_mode: SourceMode
    provider_id: str
    provider_name: str
    retrieved_at: datetime | None = None
    options: list[ProviderHotelRecord] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class HotelProviderError(Exception):
    """Signals provider failures mapped to user-safe API errors."""


class HotelValidationError(Exception):
    """Carries deterministic validation messages from hotel service."""

    def __init__(self, details: list[dict[str, str]]) -> None:
        super().__init__("Hotel search validation failed.")
        self.details = details
