"""Hotel discovery API routes for BUILD-05."""

from fastapi import APIRouter, HTTPException, status

from app.application.hotel_search_service import HotelSearchService
from app.config import load_settings
from app.models.hotels import (
    HotelProviderError,
    HotelSearchRequest,
    HotelSearchResponse,
    HotelValidationError,
)
from app.providers.provider_registry import build_hotel_provider

router = APIRouter(prefix="/api/v1/hotels", tags=["hotels"])


@router.post("/search", response_model=HotelSearchResponse)
def search_hotels(request: HotelSearchRequest) -> HotelSearchResponse:
    provider = build_hotel_provider(load_settings())
    service = HotelSearchService(provider)

    try:
        return service.search(request)
    except HotelValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Hotel search validation failed.",
                "details": exc.details,
            },
        ) from exc
    except HotelProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "type": "PROVIDER_ERROR",
                "message": str(exc) or "Hotel provider is currently unavailable.",
                "details": [],
            },
        ) from exc

