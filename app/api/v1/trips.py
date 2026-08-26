"""Trip planning API routes for BUILD-06."""

from fastapi import APIRouter, HTTPException, Response, status

from app.application.flight_search_service import FlightSearchService
from app.application.hotel_search_service import HotelSearchService
from app.application.multi_city_planning_service import MultiCityPlanningService
from app.application.trip_constraint_recovery_service import TripConstraintRecoveryService
from app.application.trip_preference_service import ConstraintAwarePlanningService
from app.application.trip_planning_service import TripPlanningService
from app.application.trip_scenario_service import TripScenarioService
from app.application.weather_context_service import WeatherContextService
from app.config import load_settings
from app.models.trips import (
    ConstraintAwareMultiCityPlanningRequest,
    ConstraintAwareMultiCityPlanningResponse,
    ConstraintRecoveryRequest,
    ConstraintRecoveryResponse,
    ConstraintAwareTripPlanningRequest,
    ConstraintAwareTripPlanningResponse,
    MultiCityPlanningExecutionError,
    MultiCityPlanningResponse,
    MultiCityPlanningValidationError,
    MultiCityTripRequest,
    TripPlanningExecutionError,
    TripPlanningRequest,
    TripPlanningResponse,
    TripPlanningValidationError,
    TripScenarioRequest,
    TripScenarioResponse,
    TripScenarioValidationError,
)
from app.models.weather import WeatherContextRequest, WeatherContextResponse
from app.providers.provider_registry import (
    build_demo_weather_provider,
    build_flight_provider,
    build_hotel_provider,
    build_weather_provider,
)

router = APIRouter(prefix="/api/v1/trips", tags=["trips"])


@router.post("/recovery", response_model=ConstraintRecoveryResponse)
def evaluate_constraint_recovery(
    payload: ConstraintRecoveryRequest,
    response: Response,
) -> ConstraintRecoveryResponse:
    service = _build_constraint_recovery_service()

    try:
        result = service.evaluate(payload)
    except (TripPlanningValidationError, MultiCityPlanningValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Constraint recovery validation failed.",
                "details": exc.details,
            },
        ) from exc
    except (TripPlanningExecutionError, MultiCityPlanningExecutionError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "type": "PROVIDER_ERROR",
                "message": str(exc),
                "details": [],
            },
        ) from exc

    if result.recovery_status == "PARTIAL_SUCCESS":
        response.status_code = status.HTTP_207_MULTI_STATUS

    return result


@router.post("/plan-with-preferences", response_model=ConstraintAwareTripPlanningResponse)
def plan_trip_with_preferences(
    payload: ConstraintAwareTripPlanningRequest,
    response: Response,
) -> ConstraintAwareTripPlanningResponse:
    service = _build_constraint_aware_planning_service()

    try:
        result = service.plan_trip_with_preferences(payload.trip_request, payload.preferences)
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

    if result.planning.planning_status == "PARTIAL_SUCCESS":
        response.status_code = status.HTTP_207_MULTI_STATUS

    return result


@router.post(
    "/multi-city/plan-with-preferences",
    response_model=ConstraintAwareMultiCityPlanningResponse,
)
def plan_multi_city_trip_with_preferences(
    payload: ConstraintAwareMultiCityPlanningRequest,
    response: Response,
) -> ConstraintAwareMultiCityPlanningResponse:
    service = _build_constraint_aware_planning_service()

    try:
        result = service.plan_multi_city_with_preferences(
            payload.trip_request, payload.preferences
        )
    except MultiCityPlanningValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Multi-city planning validation failed.",
                "details": exc.details,
            },
        ) from exc
    except MultiCityPlanningExecutionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={
                "type": "PROVIDER_ERROR",
                "message": str(exc),
                "details": [],
            },
        ) from exc

    if result.planning.planning_status == "PARTIAL_SUCCESS":
        response.status_code = status.HTTP_207_MULTI_STATUS

    return result


@router.post("/multi-city/plan", response_model=MultiCityPlanningResponse)
def plan_multi_city_trip(
    request: MultiCityTripRequest, response: Response
) -> MultiCityPlanningResponse:
    service = _build_multi_city_planning_service()

    try:
        result = service.plan_journey(request)
    except MultiCityPlanningValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Multi-city planning validation failed.",
                "details": exc.details,
            },
        ) from exc
    except MultiCityPlanningExecutionError as exc:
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


@router.post("/plan", response_model=TripPlanningResponse)
def plan_trip(request: TripPlanningRequest, response: Response) -> TripPlanningResponse:
    service = _build_trip_planning_service()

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


@router.post("/weather-context", response_model=WeatherContextResponse)
def get_trip_weather_context(request: WeatherContextRequest) -> WeatherContextResponse:
    service = _build_weather_context_service()
    return service.get_context(request)


@router.post("/scenario", response_model=TripScenarioResponse)
def evaluate_trip_scenario(
    request: TripScenarioRequest, response: Response
) -> TripScenarioResponse:
    service = TripScenarioService(_build_trip_planning_service())

    try:
        result = service.evaluate(request)
    except TripScenarioValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Trip scenario validation failed.",
                "details": exc.details,
            },
        ) from exc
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

    if result.adjusted.planning_status == "PARTIAL_SUCCESS":
        response.status_code = status.HTTP_207_MULTI_STATUS

    return result


def _build_trip_planning_service() -> TripPlanningService:
    settings = load_settings()
    flight_service = FlightSearchService(build_flight_provider(settings))
    hotel_service = HotelSearchService(build_hotel_provider(settings))
    return TripPlanningService(flight_service, hotel_service)


def _build_multi_city_planning_service() -> MultiCityPlanningService:
    settings = load_settings()
    flight_service = FlightSearchService(build_flight_provider(settings))
    hotel_service = HotelSearchService(build_hotel_provider(settings))
    return MultiCityPlanningService(flight_service, hotel_service)


def _build_constraint_aware_planning_service() -> ConstraintAwarePlanningService:
    trip_service = _build_trip_planning_service()
    multi_city_service = _build_multi_city_planning_service()
    return ConstraintAwarePlanningService(trip_service, multi_city_service)


def _build_constraint_recovery_service() -> TripConstraintRecoveryService:
    return TripConstraintRecoveryService(_build_constraint_aware_planning_service())


def _build_weather_context_service() -> WeatherContextService:
    settings = load_settings()
    provider = build_weather_provider(settings)
    fallback_provider = None
    if settings.real_data_enabled and settings.weather_demo_fallback_enabled:
        fallback_provider = build_demo_weather_provider()

    return WeatherContextService(
        provider,
        demo_fallback_provider=fallback_provider,
        allow_demo_fallback=settings.real_data_enabled and settings.weather_demo_fallback_enabled,
    )


