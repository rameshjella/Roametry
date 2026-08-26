"""Destination discovery API routes for BUILD-40."""

from fastapi import APIRouter

from app.application.destination_activity_service import DestinationActivityService
from app.application.destination_discovery_service import DestinationDiscoveryService
from app.config import load_settings
from app.models.destinations import (
    DestinationActivityResponse,
    DestinationSearchRequest,
    DestinationSearchResponse,
    ProviderDestinationActivityRequest,
)
from app.providers.provider_registry import build_destination_provider

router = APIRouter(prefix="/api/v1/destinations", tags=["destinations"])


@router.post("/search", response_model=DestinationSearchResponse)
def search_destinations(payload: DestinationSearchRequest) -> DestinationSearchResponse:
    service = _build_destination_discovery_service()
    return service.search(payload)


@router.post("/activities", response_model=DestinationActivityResponse)
def search_destination_activities(
    payload: ProviderDestinationActivityRequest,
) -> DestinationActivityResponse:
    service = _build_destination_activity_service()
    return service.search(payload)


def _build_destination_discovery_service() -> DestinationDiscoveryService:
    settings = load_settings()
    provider = build_destination_provider(settings)
    return DestinationDiscoveryService(
        provider,
        default_limit=settings.destination_default_limit,
        max_limit=settings.destination_max_limit,
        min_query_length=settings.destination_min_query_length,
    )


def _build_destination_activity_service() -> DestinationActivityService:
    settings = load_settings()
    provider = build_destination_provider(settings)
    return DestinationActivityService(
        provider,
        cache_ttl_seconds=settings.destination_cache_ttl_seconds,
        cache_max_entries=settings.destination_cache_max_entries,
    )


