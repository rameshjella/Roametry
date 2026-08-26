"""Canonical models for BUILD-40 destination discovery."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

DestinationSourceMode = Literal["LIVE", "DEMO", "UNAVAILABLE"]
DestinationFreshness = Literal["RETRIEVED", "CACHED", "UNAVAILABLE", "UNKNOWN"]


class DestinationSearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=120)
    limit: int = Field(default=8, ge=1, le=20)

    @field_validator("query", mode="before")
    @classmethod
    def normalize_query(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        return " ".join(value.split()).strip()


class ProviderDestinationSearchRequest(BaseModel):
    query: str
    limit: int


class ProviderDestinationActivityRequest(BaseModel):
    destination_query: str
    latitude: float | None = None
    longitude: float | None = None
    interest_tags: list[str] = Field(default_factory=list, max_length=8)
    limit: int = Field(default=24, ge=1, le=40)


class ProviderDestinationRecord(BaseModel):
    provider_id: str
    display_name: str
    name: str
    latitude: float | None = None
    longitude: float | None = None
    destination_type: str | None = None
    country: str | None = None
    region: str | None = None
    city_or_locality: str | None = None


class ProviderDestinationSearchResult(BaseModel):
    source_mode: Literal["LIVE", "DEMO"]
    provider_id: str
    provider_name: str
    retrieved_at: datetime | None = None
    freshness: DestinationFreshness = "RETRIEVED"
    results: list[ProviderDestinationRecord] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class DestinationRecord(BaseModel):
    id: str
    name: str
    canonical_display_name: str
    city_or_locality: str | None = None
    region: str | None = None
    country: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    destination_type: str | None = None
    source: str
    source_id: str


class DestinationSearchMetadata(BaseModel):
    result_count: int
    result_limit: int
    ordering_strategy: list[str]
    deduplication_strategy: list[str]
    generated_at: datetime


class DestinationSearchProvenance(BaseModel):
    provider_id: str
    provider_name: str
    source_mode: DestinationSourceMode
    freshness: DestinationFreshness
    retrieved_at: datetime | None = None
    attribution: str | None = None


class DestinationSearchResponse(BaseModel):
    slice: Literal["BUILD-40_DESTINATION_DISCOVERY"] = "BUILD-40_DESTINATION_DISCOVERY"
    search_status: Literal["SUCCESS", "EMPTY", "UNAVAILABLE", "INVALID_QUERY"]
    query: str
    results: list[DestinationRecord] = Field(default_factory=list)
    metadata: DestinationSearchMetadata
    provenance: DestinationSearchProvenance
    message: str
    warnings: list[str] = Field(default_factory=list)


class DestinationActivityRecord(BaseModel):
    id: str
    name: str
    canonical_display_name: str
    category: str
    city_or_locality: str | None = None
    region: str | None = None
    country: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    distance_from_center_km: float | None = None
    source: str
    source_id: str
    source_url: str | None = None


class DestinationActivityMetadata(BaseModel):
    result_count: int
    result_limit: int
    ordering_strategy: list[str]
    generated_at: datetime


class DestinationActivityResponse(BaseModel):
    slice: Literal["BUILD-41_DESTINATION_ACTIVITY_CONTEXT"] = "BUILD-41_DESTINATION_ACTIVITY_CONTEXT"
    status: Literal["SUCCESS", "PARTIAL_SUCCESS", "EMPTY", "UNAVAILABLE", "INVALID_QUERY"]
    destination_query: str
    activity_results: list[DestinationActivityRecord] = Field(default_factory=list)
    metadata: DestinationActivityMetadata
    provenance: DestinationSearchProvenance
    message: str
    warnings: list[str] = Field(default_factory=list)


class DestinationProviderError(Exception):
    """Signals destination provider failures for user-safe API handling."""

