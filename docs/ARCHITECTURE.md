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
-> `POST /api/v1/flights/search`
-> `FlightSearchService`
-> `FlightProvider`
-> `DemoFlightProvider`
-> canonical `FlightOption` normalization
-> source metadata
-> React flight results

## BUILD-05 Hotel Discovery Realization
BUILD-05 adds a second independent travel-domain capability:

React Hotel Discovery UI
-> `POST /api/v1/hotels/search`
-> `HotelSearchService`
-> `HotelProvider`
-> `DemoHotelProvider`
-> canonical `HotelOption` normalization
-> source metadata
-> React hotel results

## BUILD-06 Trip Planning Realization
BUILD-06 introduces the first cross-domain orchestration capability:

React Trip Planning UI
-> `tripPlanningApi.ts`
-> `POST /api/v1/trips/plan`
-> `TripPlanningService`
-> `FlightSearchService` + `HotelSearchService`
-> provider boundaries (`FlightProvider`, `HotelProvider`)
-> deterministic trip composition
-> canonical `TripOption` list
-> compare/decide UI

## BUILD-07 Deep Comparison and Scenario Realization
BUILD-07 extends deterministic planning with decision-support interaction:

React Trip Planning compare workspace
-> `tripPlanningApi.ts`
-> `POST /api/v1/trips/scenario`
-> `TripScenarioService`
-> `TripPlanningService`
-> `FlightSearchService` + `HotelSearchService`
-> provider boundaries
-> canonical original-vs-adjusted scenario response
-> React what-changed and decision-signal rendering

## BUILD-08 Decision Workspace Realization
BUILD-08 adds local-first persistence for decision contexts:

React Decision Workspace UI
-> `DecisionWorkspaceRepository` abstraction
-> `LocalDecisionWorkspaceRepository` (browser storage)
-> saved scenario definition (schema versioned)
-> restore through existing APIs (`/api/v1/trips/plan`, `/api/v1/trips/scenario`)
-> deterministic recalculation
-> restored plan/scenario UX

## BUILD-09 Decision Intelligence Workspace Realization
BUILD-09 upgrades saved-decision usability without changing persistence boundaries:

DecisionWorkspace UI selectors
-> local search/filter/group/sort
-> grouped scenario cards
-> baseline-aware comparison
-> deterministic difference indicators
-> repository-backed restore/update/delete

## BUILD-10 Decision Accelerator Realization
BUILD-10 improves decision speed/clarity in the existing saved-scenario flow:

DecisionWorkspace comparison flow
-> deterministic quick decision presets
-> baseline session-memory repository abstraction
-> compact decision summary strip
-> clearer baseline-relative what-changed output
-> deterministic decision signals on scenario cards

## BUILD-11 Multi-City Journey Realization
BUILD-11 extends planning from single-destination to coherent multi-city orchestration:

React Multi-City Journey Planner UI
-> `tripPlanningApi.ts`
-> `POST /api/v1/trips/multi-city/plan`
-> `MultiCityPlanningService`
-> `FlightSearchService` + `HotelSearchService`
-> provider boundaries
-> bounded multi-city composition
-> canonical `MultiCityTripOption` list
-> journey-oriented result cards

## BUILD-12 Multi-City Decision Continuity Realization
BUILD-12 extends existing Decision Workspace abstractions to include multi-city decisions:

React Trip Planning + Multi-City Planner
-> shared `DecisionWorkspaceRepository` abstraction
-> `LocalDecisionWorkspaceRepository`
-> schema-aware saved scenario records (`SINGLE_TRIP` / `MULTI_CITY`)
-> restore through existing deterministic APIs (`/api/v1/trips/plan`, `/api/v1/trips/multi-city/plan`)
-> recalculated results and safe selected-option reconciliation

## BUILD-13 Unified Decision Workspace Realization
BUILD-13 unifies decision continuity across both planning modes in one workspace layer:

App-level Decision Workspace hub
-> shared `DecisionWorkspace` UI across both planners
-> shared `DecisionWorkspaceRepository` + `LocalDecisionWorkspaceRepository`
-> journey-type aware search/filter/group/sort for mixed records
-> explicit mixed-type comparison block with same-type compare continuity
-> planner-specific restore routing with deterministic recalculation

## BUILD-14 Constraint-Aware Trip Intelligence Realization
BUILD-14 adds deterministic preference evaluation without changing provider boundaries:

React planners (single-trip + multi-city)
-> preference-aware API clients
-> `POST /api/v1/trips/plan-with-preferences` or `POST /api/v1/trips/multi-city/plan-with-preferences`
-> `ConstraintAwarePlanningService`
-> existing `TripPlanningService` / `MultiCityPlanningService`
-> canonical trip options
-> deterministic constraint evaluation + scoring + ranking metadata
-> explainable result cards + workspace persistence of preference intent

## BUILD-15 Constraint Recovery Realization
BUILD-15 adds bounded recovery guidance when must-have constraints eliminate candidates:

React planners (single-trip + multi-city)
-> recovery API client
-> `POST /api/v1/trips/recovery`
-> `TripConstraintRecoveryService`
-> `ConstraintAwarePlanningService`
-> existing planner orchestration (`TripPlanningService` / `MultiCityPlanningService`)
-> deterministic recovery suggestions (non-destructive)
-> explicit apply/reset UX preserving original intent until user action

## BUILD-44 Home/Landing Product Entry Realization
BUILD-44 strengthens the entry surface without changing backend architecture:

React App shell/Home
-> quick-start intent capture
-> handoff into existing `TripPlanningForm`
-> existing API clients and endpoints
-> existing services/providers/contracts
-> unchanged deterministic planning and decision behavior

## Chosen Style
Roametry remains a modular monolith with strict boundaries:

Frontend UI (React)
-> Application/API Boundary (FastAPI)
-> Application Services
-> Providers
-> Models

## Key Separation Rules
- Frontend communicates only through application-level API contracts.
- FastAPI route handlers remain thin; use cases execute in application services.
- Flight and Hotel domains remain independent.
- Cross-domain relationships are owned only by `TripPlanningService`.
- Scenario evaluation is owned by `TripScenarioService` and composes `TripPlanningService`.
- Providers stay behind interfaces; Trip Planning never calls providers directly.
- Decision Workspace UI does not call `localStorage` directly; it depends on repository abstraction.

## Current Runtime Foundation
- `GET /health`
- `GET /api/v1/status`
- `POST /api/v1/planning/preview`
- `POST /api/v1/flights/search`
- `POST /api/v1/hotels/search`
- `POST /api/v1/trips/plan`
- `POST /api/v1/trips/plan-with-preferences`
- `POST /api/v1/trips/scenario`
- `POST /api/v1/trips/multi-city/plan`
- `POST /api/v1/trips/multi-city/plan-with-preferences`
- `POST /api/v1/trips/recovery`
- `POST /api/v1/trips/weather-context`
- `POST /api/v1/destinations/search`

## BUILD-06 Data and Determinism Notes
- Trip input is normalized once, then mapped to domain requests.
- Combination is bounded (top 3 flights, top 3 hotels, max 5 trip options).
- Ordering is deterministic: estimated trip total, then component totals, then stable id.
- Pricing remains transparent and estimated (no final-cost claims).
- Partial domain failures return structured partial results without fabricated options.

## BUILD-07 Data and Determinism Notes
- Scenario adjustments are deterministic and typed (travelers, rooms, budget, priority).
- Original and adjusted results are returned together for non-destructive comparison.
- Ranking and change explanations are rule-derived from canonical data only.

## BUILD-08 Data and Determinism Notes
- Saved scenarios store canonical reproducible definitions, not full opaque UI snapshots.
- Restore path recalculates through existing backend APIs.
- Saved schema includes explicit `schema_version` for future migration safety.

## BUILD-09 Data and Determinism Notes
- Organization controls are deterministic and local-only.
- Group/filter/sort do not mutate persisted records.
- Baseline comparison derives only from canonical saved scenario fields.

## BUILD-10 Data and Determinism Notes
- Presets rank only currently selected saved scenarios (max 3) using canonical saved fields.
- Tie-breaking is explicit and deterministic; no random/positional winner logic.
- Best Value is conditionally available only when canonical VALUE fit labels are present.
- Baseline memory persists for the current session only and handles malformed/missing state safely.

## BUILD-11 Data and Determinism Notes
- Multi-city validation runs before provider calls (continuity, chronology, and stay compatibility).
- Orchestration remains at application-service boundary (`MultiCityPlanningService`); providers are not called directly.
- Composition is intentionally bounded (top 2 flights per leg, top 2 hotels per stay, max 8 journey options).
- Pricing remains additive and transparent: transportation total + accommodation total.
- Ranking is deterministic by selected priority and explicit tie-breakers.
- Partial and empty outcomes are returned explicitly per leg/stay domain scope.

## BUILD-12 Data and Determinism Notes
- Saved decisions remain compact: canonical request + deterministic adjustments + selected option ids + small snapshot.
- Multi-city decisions reuse the existing Decision Workspace repository abstraction and restore through deterministic recalculation rather than persisting provider result payloads.
- Legacy single-trip records are interpreted safely and normalized at read-time without destructive rewrites.
- Comparison selection stays capped at 3 and prevents incompatible cross-type comparison.

## BUILD-13 Data and Determinism Notes
- Unified workspace operations stay local-only and deterministic across `SINGLE_TRIP` and `MULTI_CITY` records.
- Mixed-type comparison is blocked with explicit guidance; no conversion/fabricated cross-type metrics are introduced.
- Single-trip and multi-city restore both reconcile stale selected option ids safely after canonical recalculation.
- Schema version remains `2`; migration/sanitization behavior is preserved.

## BUILD-14 Data and Determinism Notes
- Preference profiles are typed and explicit: hard constraints, soft preferences, avoid preferences, priority.
- Constraint-aware ranking is deterministic and bounded; no random ordering or hidden weighting.
- Missing/partial evaluability is represented explicitly in structured preference-match metadata.
- Hard-constraint elimination never auto-relaxes user constraints; relaxation hints are advisory only.
- Preference-aware restore recalculates on current planner results; stale scores are not replayed.

## BUILD-15 Data and Determinism Notes
- Recovery suggestions are generated from canonical hard-constraint fields only.
- Relaxation search is bounded and single-constraint only; no combinatorial exploration.
- Recovery evaluation never mutates original request/profile and never auto-applies relaxed constraints.
- Every suggestion carries explicit warning text that it is a relaxed evaluation, not original requirement compliance.

## BUILD-16 Recovery Validation and Multi-City Diagnostics Realization
BUILD-16 strengthens trust and observability for recovery without changing orchestration ownership:

React planners (single-trip + multi-city)
-> existing recovery API client
-> `POST /api/v1/trips/recovery`
-> `TripConstraintRecoveryService`
-> deterministic structured `suggestions[].diagnostic` derivation from canonical option data
-> compact recovery-card scope/detail rendering
-> existing explicit apply/reset semantics

Local E2E execution remains explicitly gated (`ROAMETRY_RUN_LOCAL_E2E`) and now runs through a repeatable scripted path with backend health verification (`scripts/run-local-e2e.ps1`).

## BUILD-39 Real Data Foundation Realization
BUILD-39 adds the first real-data provider slice without changing core planning ownership:

React Trip Planning UI
-> `weatherContextApi.ts`
-> `POST /api/v1/trips/weather-context`
-> `WeatherContextService`
-> `WeatherProvider`
-> `OpenMeteoWeatherProvider` (or explicit demo fallback)
-> canonical weather-context response with provenance
-> Trip Planning weather context card

Key properties:
- additive endpoint only (no breaking planner contract changes)
- bounded provider behavior (timeout + bounded in-memory cache)
- explicit provenance states (`LIVE`, `DEMO`, `UNAVAILABLE`)
- no provider-specific response schema leakage to frontend

## BUILD-40 Real Destination Discovery Realization
BUILD-40 adds a dedicated real discovery slice and planner handoff while preserving existing planner ownership:

React Destination Discovery UI
-> `destinationDiscoveryApi.ts`
-> `POST /api/v1/destinations/search`
-> `DestinationDiscoveryService`
-> `DestinationProvider`
-> `NominatimDestinationProvider`
-> canonical destination response with provenance/freshness
-> `Plan this destination` prefill handoff into existing `TripPlanningForm`

Key properties:
- additive API and UI integration (no planner engine duplication)
- deterministic deduplication (`provider_name + provider_id`)
- provider relevance order preserved
- explicit unavailable/no-result states with no fake-live fallback data

## BUILD-42 Maps and Geographic Experience Realization
BUILD-42 adds map utility and deterministic geographic analysis without changing orchestration ownership:

React itinerary builder
-> canonical saved itinerary data (`map_points`, day timeline, provenance)
-> OpenStreetMap tile map rendering (`Leaflet` + `react-leaflet`)
-> deterministic geography signals (cluster count, spread, sequence distance, backtracking)
-> synchronized day filtering and selected-stop focus across map and timeline

Key properties:
- no direct frontend calls to map/geocoding/routing providers beyond tile rendering
- no planner/ranking/recovery service rewrites
- no fabricated geographic coordinates or route-time claims

## BUILD-43 Realistic Flight and Hotel Experience Realization
BUILD-43 upgrades discovery realism while preserving existing orchestration:

React flight/hotel discovery UI
-> API client modules
-> `POST /api/v1/flights/search` and `POST /api/v1/hotels/search`
-> `FlightSearchService` / `HotelSearchService`
-> provider boundaries (`FlightProvider` / `HotelProvider`)
-> optional Amadeus sandbox adapters or explicit demo/unavailable providers
-> normalized canonical contracts reused by trip-planning and decision flows

Key properties:
- no frontend direct calls to external travel providers
- explicit `DEMO`/`LIVE`/`SANDBOX` provenance states with retrieval timestamp support
- fallback-disable paths can return explicit unavailable errors rather than silent demo substitution

## BUILD-22 Visual Confidence and Responsive Validation Realization
BUILD-22 strengthens release confidence without architecture expansion:

React UI + shared CSS
-> deterministic frontend interaction-contract tests (viewport matrix)
-> existing API clients / FastAPI / application services / providers (unchanged)

No screenshot/pixel runtime infrastructure is added in BUILD-22; visual/responsive confidence is improved through zero-dependency frontend validation and bounded style hardening.

## BUILD-16 Data and Determinism Notes
- `suggestions[].affected_scope` remains backward-compatible string output and is now derived from structured deterministic diagnostics when available.
- `suggestions[].diagnostic` adds canonical scope/value metadata (`JOURNEY_WIDE`, `FLIGHT_LEG`, `STAY`, `MULTIPLE_LEGS`, `MULTIPLE_STAYS`, `UNKNOWN`) without breaking BUILD-15 consumers.
- Diagnostic values are derived only from canonical option fields; no inferred/fabricated leg/stay pinpointing is allowed.
- Unknown/unsupported pinpointing safely falls back to broader scope labels.

## BUILD-17 Product Quality Gate Realization
BUILD-17 strengthens validation observability while preserving the same runtime architecture:

React UI
-> local E2E suite with named scenarios (`E2E-*`)
-> existing API client contracts
-> FastAPI application boundary
-> existing application orchestration services
-> deterministic providers

The BUILD-17 change is validation-layer granularity and traceability, not orchestration redesign.

## BUILD-17 Data and Determinism Notes
- Local E2E scenarios are split into independently understandable journeys rather than bundled broad flows.
- Assertions prioritize user-visible behavior (headings, labels, totals, status, diagnostics, compare/recovery controls).
- Determinism checks are preserved through repeated canonical journey requests where practical.

## Data Strategy
- Free-provider-first by default.
- Demo/mock fallback when live providers are unavailable.
- Data origin remains explicit (`DEMO`, `LIVE`, `MIXED`, `UNKNOWN`).
