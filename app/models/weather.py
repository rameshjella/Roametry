"""Canonical models for BUILD-39 weather context integration."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

WeatherSourceMode = Literal["DEMO", "LIVE"]
WeatherDataStatus = Literal["LIVE", "DEMO", "UNAVAILABLE"]
WeatherFreshness = Literal["RETRIEVED", "UNAVAILABLE", "UNKNOWN"]


class WeatherContextRequest(BaseModel):
    destination_city: str = Field(min_length=1, max_length=120)
    departure_date: date
    return_date: date

    @model_validator(mode="after")
    def validate_dates(self) -> "WeatherContextRequest":
        if self.return_date < self.departure_date:
            raise ValueError("Return date cannot be before departure date.")
        return self


class ProviderWeatherRequest(BaseModel):
    latitude: float
    longitude: float
    start_date: date
    end_date: date
    timezone: str = "auto"


class ProviderWeatherDay(BaseModel):
    date: date
    temperature_max_c: float | None = None
    temperature_min_c: float | None = None
    precipitation_probability_max_pct: float | None = None


class ProviderWeatherResult(BaseModel):
    source_mode: WeatherSourceMode
    provider_id: str
    provider_name: str
    latitude: float
    longitude: float
    timezone: str | None = None
    retrieved_at: datetime | None = None
    days: list[ProviderWeatherDay] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class WeatherLocation(BaseModel):
    city: str
    latitude: float
    longitude: float
    timezone: str | None = None


class WeatherProvenance(BaseModel):
    source: str
    source_type: Literal["external", "demo", "system"]
    data_status: WeatherDataStatus
    freshness: WeatherFreshness
    retrieved_at: datetime | None = None
    attribution: str | None = None


class WeatherContextResponse(BaseModel):
    slice: Literal["BUILD-39_WEATHER_CONTEXT"] = "BUILD-39_WEATHER_CONTEXT"
    destination_city: str
    departure_date: date
    return_date: date
    location: WeatherLocation | None = None
    days: list[ProviderWeatherDay] = Field(default_factory=list)
    provenance: WeatherProvenance
    message: str
    warnings: list[str] = Field(default_factory=list)


class WeatherProviderError(Exception):
    """Signals provider-layer weather failures with user-safe mapping."""

