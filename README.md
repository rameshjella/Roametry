# Roametry

Roametry is an intelligent travel-planning application focused on explainable, personalized, and adaptable trip planning.

## Current Status
BUILD-05 is complete.

Two real travel-domain capabilities are now working:

React UI -> API client -> FastAPI API -> domain application service -> provider boundary -> deterministic demo provider -> normalized response -> React UI.

## Locked Architecture
- Frontend: React + TypeScript (`frontend/`)
- Backend/API boundary: Python FastAPI (`app.main:app`)
- Internal style: API-first modular monolith
- Rules: domain/application logic remains UI-framework independent

## What BUILD-05 Implements
- Hotel discovery UI with destination/date/guest/room search, loading, success, empty, validation error, and API error states.
- FastAPI versioned endpoint: `POST /api/v1/hotels/search`.
- Application-level service delegation via `HotelSearchService`.
- Provider boundary via `HotelProvider` with deterministic `DemoHotelProvider`.
- Canonical provider-independent hotel models consumed by frontend.
- Explicit nightly and total-stay pricing semantics.
- Deterministic fit hints for value, location, amenities, and stay suitability.
- Explicit source metadata (`DEMO`/`LIVE`) and demo transparency language.
- Preserved BUILD-04 flight discovery and BUILD-03 planning preview.

## What BUILD-04 Implements
- Flight discovery UI with search, loading, success, empty, validation error, and API error states.
- Frontend API client abstraction modules for planning preview and flights (no scattered `fetch()` calls).
- FastAPI versioned endpoint: `POST /api/v1/flights/search`.
- Application-level service delegation via `FlightSearchService`.
- Provider boundary via `FlightProvider` with deterministic `DemoFlightProvider`.
- Canonical provider-independent flight models consumed by frontend.
- Explicit source metadata (`DEMO`/`LIVE`) and demo transparency language.
- Preserved BUILD-03 planning preview flow and endpoint.

## What Is Intentionally Not Implemented Yet
- No live flight provider integration yet (demo provider only).
- No live hotel provider integration yet (demo provider only).
- No train/attractions/weather provider integration.
- No coordinator/agent domain behavior.
- No TripState orchestration.
- No ranking/optimization/Trip Fit/Trip Health/itinerary generation.
- No booking/payment/authentication.
- No database persistence.
- No LLM integration.

Note: BUILD-04 flight and BUILD-05 hotel discovery run in deterministic demo mode by default. No live providers are connected yet.

## Prerequisites
- Python 3.12+
- Node.js 20+
- npm 10+

## Setup
### Backend
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Frontend
```powershell
Set-Location frontend
npm install
Set-Location ..
```

## Configuration
### Backend (`.env`)
Copy `.env.example` to `.env` and optionally override:
- `ROAMETRY_ENV`
- `ROAMETRY_DEBUG`
- `ROAMETRY_LOG_LEVEL`
- `ROAMETRY_DEMO_MODE`
- `ROAMETRY_FLIGHT_PROVIDER` (default `demo`)
- `ROAMETRY_HOTEL_PROVIDER` (default `demo`)
- `ROAMETRY_APP_TITLE`
- `ROAMETRY_TAGLINE`
- `ROAMETRY_ALLOWED_ORIGINS`

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` if needed:
- `VITE_API_BASE_URL` (default `http://127.0.0.1:8000`)

## Run Locally
### Start backend
```powershell
python -m uvicorn app.main:app --reload
```

### Start frontend
```powershell
Set-Location frontend
npm run dev
```

## API Endpoints (Current)
- `GET /health`
- `GET /api/v1/status`
- `POST /api/v1/planning/preview`
- `POST /api/v1/flights/search`
- `POST /api/v1/hotels/search`

## Run Tests
### Backend tests
```powershell
python -m pytest
```

### Frontend tests
```powershell
Set-Location frontend
npm run test
```

## Current Vertical Slice UX States
- IDLE
- LOADING
- SUCCESS
- EMPTY
- VALIDATION ERROR
- API ERROR

## Project Structure
- `app/` backend API boundary, application services, models, config, utilities.
- `frontend/` React + TypeScript UI app.
- `tests/` backend unit/integration/ui Python tests.
- `docs/` product/architecture/decision/governance/ledger documents.
- `data/` demo/cache placeholders.

## Development Workflow
1. Inspect current build scope and existing implementation.
2. Keep UI, API boundary, and application logic separated.
3. Add deterministic behavior and tests for each vertical slice.
4. Validate runtime startup and tests before completion.
5. Update architecture/decision docs and phase ledger.

## Next Build
BUILD-06: introduce first cross-domain aggregation workflow (flight + hotel) with explicit explainability scaffolding, without booking flows.
