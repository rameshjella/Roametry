"""Roametry BUILD-15 API entrypoint and vertical slice boundary."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse

from app.api.v1.flights import router as flights_router
from app.api.v1.hotels import router as hotels_router
from app.api.v1.destinations import router as destinations_router
from app.api.v1.planning import router as planning_router
from app.api.v1.trips import router as trips_router
from app.config import load_settings
from app.models.api_errors import ApiErrorPayload, ApiErrorResponse
from app.models.planning_preview import ValidationMessage
from app.utils.logging_utils import configure_logging, get_logger


def startup_diagnostics() -> dict[str, str | bool]:
    settings = load_settings()
    return {
        "environment": settings.environment,
        "demo_mode": settings.demo_mode,
        "log_level": settings.log_level,
        "app_title": settings.app_title,
    }


def create_app() -> FastAPI:
    settings = load_settings()
    configure_logging(settings.log_level)
    logger = get_logger("roametry.startup")

    app = FastAPI(
        title=settings.app_title,
        version="0.15.0",
        description="Roametry API-first modular monolith with deterministic planning, unified decision continuity, constraint-aware intelligence, and bounded recovery guidance.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def request_validation_exception_handler(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details = [
            ValidationMessage(
                code="REQUEST_VALIDATION_ERROR",
                field=".".join(str(item) for item in error["loc"] if item != "body"),
                message=error["msg"],
            )
            for error in exc.errors()
        ]
        payload = ApiErrorResponse(
            error=ApiErrorPayload(
                type="VALIDATION_ERROR",
                message="Request validation failed.",
                details=details,
            )
        )
        return JSONResponse(status_code=422, content=payload.model_dump())

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
        if isinstance(exc.detail, dict) and {"type", "message"}.issubset(exc.detail):
            payload = ApiErrorResponse(
                error=ApiErrorPayload(
                    type=str(exc.detail["type"]),
                    message=str(exc.detail["message"]),
                    details=exc.detail.get("details", []),
                )
            )
        else:
            payload = ApiErrorResponse(
                error=ApiErrorPayload(
                    type="HTTP_ERROR",
                    message="Request could not be completed.",
                    details=[],
                )
            )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception in API boundary: %s", exc)
        payload = ApiErrorResponse(
            error=ApiErrorPayload(
                type="INTERNAL_ERROR",
                message="Unexpected server error.",
                details=[],
            )
        )
        return JSONResponse(status_code=500, content=payload.model_dump())

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "roametry"}

    @app.get("/api/v1/status")
    def api_status() -> dict[str, str | bool]:
        return {
            "build": "BUILD-15",
            "architecture": "react_frontend_plus_python_api",
            "demo_mode": settings.demo_mode,
        }

    @app.get("/", response_class=HTMLResponse)
    def landing() -> str:
        return """
        <!doctype html>
        <html lang=\"en\">
        <head>
            <meta charset=\"utf-8\" />
            <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
            <title>Roametry API</title>
            <style>
                body { margin: 0; font-family: Inter, Segoe UI, Arial, sans-serif; background: #f8f9fd; color: #101327; }
                .shell { max-width: 860px; margin: 0 auto; padding: 3rem 1.2rem; }
                .brand { letter-spacing: 0.08em; text-transform: uppercase; font-size: 0.8rem; color: #3b4cc0; font-weight: 700; }
                h1 { margin: 0.75rem 0 0; font-size: clamp(1.8rem, 4.5vw, 2.6rem); }
                p { color: #2f3659; line-height: 1.5; }
                .note { margin-top: 1.2rem; padding: 1rem; border-radius: 12px; background: #eef1ff; border: 1px solid #d5dcff; }
                code { background: #e9ecfb; padding: 0.15rem 0.4rem; border-radius: 6px; }
            </style>
        </head>
        <body>
            <main class=\"shell\">
                <div class=\"brand\">Roametry</div>
                <h1>Roametry API is running.</h1>
                <p>BUILD-15 adds deterministic constraint-relaxation recovery guidance without auto-changing your must-have requirements.</p>
                <div class="note">Try <code>GET /health</code>, <code>GET /api/v1/status</code>, <code>POST /api/v1/planning/preview</code>, <code>POST /api/v1/flights/search</code>, <code>POST /api/v1/hotels/search</code>, <code>POST /api/v1/trips/plan</code>, <code>POST /api/v1/trips/scenario</code>, <code>POST /api/v1/trips/multi-city/plan</code>, <code>POST /api/v1/trips/plan-with-preferences</code>, <code>POST /api/v1/trips/multi-city/plan-with-preferences</code>, and <code>POST /api/v1/trips/recovery</code>.</div>
            </main>
        </body>
        </html>
        """

    app.include_router(hotels_router)
    app.include_router(flights_router)
    app.include_router(destinations_router)
    app.include_router(planning_router)
    app.include_router(trips_router)

    logger.info(
        "Roametry API startup complete | env=%s | demo_mode=%s | allowed_origins=%s",
        settings.environment,
        settings.demo_mode,
        settings.allowed_origins,
    )

    return app


app = create_app()
