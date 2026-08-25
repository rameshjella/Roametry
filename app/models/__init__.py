"""Model package for Roametry API contracts."""

from app.models.api_errors import ApiErrorResponse
from app.models.flights import (
    FlightOption,
    FlightSearchRequest,
    FlightSearchResponse,
    FlightSourceMetadata,
    NormalizedFlightSearchRequest,
)
from app.models.hotels import (
    HotelOption,
    HotelSearchRequest,
    HotelSearchResponse,
    HotelSourceMetadata,
    NormalizedHotelSearchRequest,
)
from app.models.planning_preview import (
    NormalizedPlanningIntent,
    PlanningPreviewRequest,
    PlanningPreviewResponse,
    ValidationMessage,
)
from app.models.trips import (
    TripOption,
    TripPlanningRequest,
    TripPlanningResponse,
    TripScenarioRequest,
    TripScenarioResponse,
)

__all__ = [
    "ApiErrorResponse",
    "FlightOption",
    "FlightSearchRequest",
    "FlightSearchResponse",
    "FlightSourceMetadata",
    "HotelOption",
    "HotelSearchRequest",
    "HotelSearchResponse",
    "HotelSourceMetadata",
    "NormalizedHotelSearchRequest",
    "NormalizedFlightSearchRequest",
    "NormalizedPlanningIntent",
    "PlanningPreviewRequest",
    "PlanningPreviewResponse",
    "ValidationMessage",
    "TripOption",
    "TripPlanningRequest",
    "TripPlanningResponse",
    "TripScenarioRequest",
    "TripScenarioResponse",
]
