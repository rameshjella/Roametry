# AI Engineering Context

## Purpose
Compact engineering memory for future AI coding agents working on Roametry.

## Architecture Lock (BUILD-02)
- Final customer frontend target: React (TypeScript).
- Backend application boundary: Python FastAPI API-first contracts.
- Domain layers must remain independent of frontend frameworks.

## BUILD-03 Lock
- `POST /api/v1/planning/preview` is the foundation preview endpoint.

## BUILD-04 Lock
- Flight discovery uses `FlightSearchService` + `FlightProvider` (`DemoFlightProvider` by default).

## BUILD-05 Lock
- Hotel discovery uses `HotelSearchService` + `HotelProvider` (`DemoHotelProvider` by default).
- Flight and Hotel remain independent; no direct coupling.

## BUILD-06 Lock
- Cross-domain planning endpoint: `POST /api/v1/trips/plan`.
- Cross-domain owner: `TripPlanningService` (application orchestration boundary).
- Required call chain:
  - `TripPlanningService` -> `FlightSearchService` -> `FlightProvider`
  - `TripPlanningService` -> `HotelSearchService` -> `HotelProvider`
- Public contract is trip-centric (`TripPlanningRequest`, `TripPlanningResponse`, `TripOption`).
- Combination and ordering are deterministic and bounded.
- Pricing contract is explicit and additive:
  - `flight_total` + `hotel_total` = `estimated_trip_total`
- Partial-result handling is required; do not fabricate complete trip options.
- No booking, payment, database, LLM, or agent frameworks in BUILD-06.

## Global Working Rules
1. Inspect before implementing.
2. Preserve working functionality.
3. Keep domain boundaries explicit.
4. Never hardcode secrets.
5. Keep data-source provenance truthful.
6. Prefer deterministic logic for business-critical calculations.
7. Add meaningful tests with each behavior change.
8. Validate acceptance criteria before completion.
9. Minimize unnecessary dependencies.
10. Keep the repo runnable.
