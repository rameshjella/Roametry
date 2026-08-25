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

## BUILD-04 Flight Discovery Realization
BUILD-04 adds the first real travel-domain capability:

React Flight Discovery UI
-> frontend API client module
-> `POST /api/v1/flights/search`
-> `FlightSearchService`
-> `FlightProvider` boundary
-> `DemoFlightProvider` (deterministic, offline-safe)
-> canonical `FlightOption` normalization
-> source metadata (`DEMO`/`LIVE`)
-> React flight results

## BUILD-05 Hotel Discovery Realization
BUILD-05 adds a second independent travel-domain capability:

React Hotel Discovery UI
-> frontend API client module
-> `POST /api/v1/hotels/search`
-> `HotelSearchService`
-> `HotelProvider` boundary
-> `DemoHotelProvider` (deterministic, offline-safe)
-> canonical `HotelOption` normalization
-> source metadata (`DEMO`/`LIVE`)
-> React hotel results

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
- `POST /api/v1/flights/search`: BUILD-04 deterministic flight discovery.
- `POST /api/v1/hotels/search`: BUILD-05 deterministic hotel discovery.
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
- `POST /api/v1/flights/search` accepts:
  - origin
  - destination
  - departure_date
  - return_date (for round-trip)
  - travelers
  - trip_type
- Validates route/date/traveler constraints in application service.
- Returns canonical provider-independent flight options and source provenance metadata.
- Default provider mode is deterministic demo data; live mode is not connected yet.
- `POST /api/v1/hotels/search` accepts:
  - destination
  - check_in_date
  - check_out_date
  - guests
  - rooms
- Validates stay dates and occupancy constraints in application service.
- Returns canonical provider-independent hotel options with nightly/total stay pricing.
- Includes deterministic fit hints and explicit source provenance metadata.
- Default provider mode is deterministic demo data; live mode is not connected yet.

## Core Concepts (Planned)
- Canonical TripState as shared planning state.
- Deterministic scoring/ranking for critical outcomes.
- Explainability metadata attached to recommendations.

## Data Strategy
- Free-provider-first by default.
- Demo/mock fallback when live providers are unavailable.
- Data origin must be explicit: live, cached, demo, or estimated.
