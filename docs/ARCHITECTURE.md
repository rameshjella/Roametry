# Architecture Direction

## Frontend Architecture Decision - BUILD-02
- **Chosen frontend**: React (TypeScript) single-page application in `frontend/`.
- **Chosen backend boundary**: Python FastAPI application (`app.main:app`) with API-first contracts.
- **Decision status**: LOCKED on 2026-08-25.

## BUILD-03 Vertical Slice Realization
BUILD-03 proves the first end-to-end flow:

React UI
-> API client abstraction
-> FastAPI versioned endpoint
-> Application service
-> Deterministic validation/normalization
-> Structured response
-> React rendering

## Chosen Style
Roametry remains a modular monolith with strict boundaries:

Frontend UI (React)
-> Application/API Boundary (FastAPI)
-> Application Services
-> Coordinator (future)
-> Agents (future)
-> Providers (future)
-> Intelligence (future)
-> State/Models

## Key Separation Rules
- Frontend communicates only through application-level API contracts.
- FastAPI route handlers remain thin; use cases execute in application services.
- Domain logic remains outside UI code and outside framework-specific adapters.
- Providers remain behind interfaces to avoid API lock-in (when introduced).
- Agents never depend on frontend frameworks.
- Intelligence/state/model layers are framework-agnostic.

## Current Runtime Foundation
- `GET /health`: process health endpoint.
- `GET /api/v1/status`: build/architecture status.
- `POST /api/v1/planning/preview`: BUILD-03 deterministic planning-intent preview.
- `GET /`: backend landing page for quick verification.

## Current Data/Contract Behavior
- `POST /api/v1/planning/preview` accepts minimal intent fields:
  - destination
  - start_date
  - end_date
  - travelers
  - budget
- Returns deterministic normalized response for accepted input.
- Returns structured error contract for validation/application failures.
- Clearly labels output as foundation slice, not real travel planning.

## Core Concepts (Planned)
- Canonical TripState as shared planning state.
- Deterministic scoring/ranking for critical outcomes.
- Explainability metadata attached to recommendations.

## Data Strategy
- Free-provider-first by default.
- Demo/mock fallback when live providers are unavailable.
- Data origin must be explicit: live, cached, demo, or estimated.
