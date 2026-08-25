# Roametry

Roametry is an intelligent travel-planning application focused on explainable, personalized, and adaptable trip planning.

## Current Status
BUILD-03 is complete.

The first real architectural vertical slice is now working:

React UI -> FastAPI API -> application service -> deterministic logic -> structured response -> React UI.

## Locked Architecture
- Frontend: React + TypeScript (`frontend/`)
- Backend/API boundary: Python FastAPI (`app.main:app`)
- Internal style: API-first modular monolith
- Rules: domain/application logic remains UI-framework independent

## What BUILD-03 Implements
- React planning preview screen with professional layout and responsive behavior.
- Frontend API client abstraction (no scattered `fetch()` calls).
- FastAPI versioned endpoint: `POST /api/v1/planning/preview`.
- Application-level service delegation via `PlanningPreviewService`.
- Deterministic validation/normalization for a minimal planning intent.
- Structured success and error contracts consumable by frontend.
- Preserved health/status endpoints from BUILD-02.

## What Is Intentionally Not Implemented Yet
- No flight/train/hotel/attractions/weather provider integration.
- No coordinator/agent domain behavior.
- No TripState orchestration.
- No ranking/optimization/Trip Fit/Trip Health/itinerary generation.
- No booking/payment/authentication.
- No database persistence.
- No LLM integration.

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
BUILD-04: implement the first real travel-domain capability slice with provider abstraction and deterministic domain contracts, without introducing full multi-domain planning yet.
