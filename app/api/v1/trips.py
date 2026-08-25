"""Trip planning API routes for BUILD-06."""

from fastapi import APIRouter, HTTPException, Response, status

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.trip_planning_service import TripPlanningService
from app.config import load_settings
from app.models.trips import (
    TripPlanningExecutionError,
    TripPlanningRequest,
    TripPlanningResponse,
    TripPlanningValidationError,
)
from app.providers.provider_registry import build_flight_provider, build_hotel_provider

router = APIRouter(prefix="/api/v1/trips", tags=["trips"])


@router.post("/plan", response_model=TripPlanningResponse)
def plan_trip(request: TripPlanningRequest, response: Response) -> TripPlanningResponse:
    settings = load_settings()
    flight_service = FlightSearchService(build_flight_provider(settings))
    hotel_service = HotelSearchService(build_hotel_provider(settings))
    service = TripPlanningService(flight_service, hotel_service)

    try:
        result = service.plan_trip(request)
    except TripPlanningValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Trip planning validation failed.",
                "details": exc.details,
            },
        ) from exc
    except TripPlanningExecutionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "type": "PROVIDER_ERROR",
                "message": str(exc),
                "details": [],
            },
        ) from exc

    if result.planning_status == "PARTIAL_SUCCESS":
        response.status_code = status.HTTP_207_MULTI_STATUS

    return result

