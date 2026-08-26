"""Flight discovery API routes for BUILD-04."""

from fastapi import APIRouter, HTTPException, status

from app.application.flight_search_service import FlightSearchService
from app.config import load_settings
from app.models.flights import (
    FlightProviderError,
    FlightSearchRequest,
    FlightSearchResponse,
    FlightValidationError,
)
from app.providers.provider_registry import build_flight_provider

router = APIRouter(prefix="/api/v1/flights", tags=["flights"])


@router.post("/search", response_model=FlightSearchResponse)
def search_flights(request: FlightSearchRequest) -> FlightSearchResponse:
    provider = build_flight_provider(load_settings())
    service = FlightSearchService(provider)

    try:
        return service.search(request)
    except FlightValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Flight search validation failed.",
                "details": exc.details,
            },
        ) from exc
    except FlightProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "type": "PROVIDER_ERROR",
                "message": str(exc) or "Flight provider is currently unavailable.",
                "details": [],
            },
        ) from exc

