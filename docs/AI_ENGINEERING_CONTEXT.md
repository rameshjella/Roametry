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

## BUILD-07 Lock
- Scenario endpoint: `POST /api/v1/trips/scenario`.
- Scenario orchestration owner: `TripScenarioService`.
- `TripScenarioService` composes `TripPlanningService`; it does not call providers directly.
- Compare selection cap is 3 options.
- Scenario outputs must include original and adjusted results with deterministic deltas.
- No new paid services, no LLM integration, and no runtime dependency expansion.

## BUILD-08 Lock
- Saved scenarios are frontend-local only (browser storage), behind repository abstraction.
- Restore flow must recalculate through existing planning/scenario APIs.
- Saved schema is versioned; malformed data must fail safely.
- No backend persistence endpoints, database, authentication, or cloud sync in BUILD-08.

## BUILD-09 Lock
- Decision workspace organization (search/filter/group/sort) stays frontend-local and deterministic.
- Baseline comparison and delta signals must be rule-derived from saved canonical fields.
- No schema-version bump unless strictly required; BUILD-09 keeps schema version 1.

## BUILD-10 Lock
- Decision Accelerator is a refinement build for saved-scenario decision speed and clarity.
- Quick presets must reuse canonical deterministic signals and explicit tie-breakers.
- Baseline memory is session-scoped only and must remain behind an abstraction (no direct component storage calls).
- Best Value can only appear when canonical VALUE fit data supports it.
- No backend persistence, no API contract break, no LLM/agent/rag/vector dependency.

## BUILD-11 Lock
- Multi-city endpoint: `POST /api/v1/trips/multi-city/plan`.
- Multi-city orchestration owner: `MultiCityPlanningService`.
- `MultiCityPlanningService` must call `FlightSearchService` and `HotelSearchService`, never providers directly.
- Validation must enforce deterministic continuity/date/stay-compatibility rules before unnecessary provider calls.
- Composition must remain bounded and deterministic; avoid unbounded cartesian combinations.
- Multi-city pricing remains additive and transparent.
- Partial/empty behavior must be explicit; never fabricate complete journey options.
- No live providers, booking/payment/auth, database, or AI/LLM/runtime dependency expansion.

## BUILD-12 Lock
- Extend `DecisionWorkspaceRepository` / `LocalDecisionWorkspaceRepository`; do not introduce a second persistence architecture.
- Saved decisions must include explicit planning type and remain backward compatible with legacy single-trip records.
- Multi-city restore must recalculate via `POST /api/v1/trips/multi-city/plan`; do not persist large provider result payloads.
- Multi-city decisions reuse the existing Decision Workspace repository abstraction and restore through deterministic recalculation rather than persisting provider result payloads.
- Comparison selection must stay deterministic and reject incompatible mixed planning-type pairs.

## BUILD-16 Lock
- Recovery diagnostics are additive and optional on `ConstraintRecoverySuggestion`; do not break BUILD-15 fields.
- Diagnostic scope/value fields must come from canonical option data only; do not fabricate pinpoint leg/stay claims.
- Multi-city diagnostics may return broader scope when canonical precision is not provable.
- Keep recovery deterministic and bounded; no combinatorial/multi-step relaxation search.
- Local E2E remains env-gated (`ROAMETRY_RUN_LOCAL_E2E`, `ROAMETRY_E2E_BACKEND_URL`); when enabled, backend reachability failures must fail loudly.
- Use `scripts/run-local-e2e.ps1` as the repeatable local execution path for live E2E.

## BUILD-17 Lock
- BUILD-17 is a quality/validation build: preserve existing architecture and runtime feature semantics.
- Local E2E scenarios must be traceable with stable IDs and meaningful journey-focused names.
- Prefer user-visible assertions; avoid testing internal component implementation details.
- Keep acceptance traceability in existing docs/ledger rather than introducing duplicate documentation systems.
- Live local E2E execution must remain explicit and truthful (executed/failed/skipped states reported accurately).

## BUILD-18 Lock
- Keep BUILD-17 architecture and runtime behavior intact; BUILD-18 is hardening, not redesign.
- Live local E2E must include mixed journey-type compare protection from the unified workspace (`SINGLE_TRIP` + `MULTI_CITY` selection block + same-type recovery path).
- Unsupported recovery pinpoint fallback must remain truthful and deterministic; if live trigger is non-practical with canonical demo data, preserve layered unit/integration/UI validation instead of fabricating scenarios.
- Local E2E runner failure semantics remain mandatory: unreachable backend should fail clearly with non-zero status.

## BUILD-19 Lock
- Preserve BUILD-18 architecture/contracts/endpoints; BUILD-19 is corrective and evidence-focused.
- Keep local E2E as the canonical live gate and preserve named scenario IDs (`E2E-A01..E2E-E03`, `E2E-C02`).
- Backend-unreachable local E2E runs must fail with concise user-safe messaging and non-zero exit semantics.
- Do not fabricate deterministic live scenarios for unsupported pinpoint recovery scope; keep truthful layered coverage.

## BUILD-20 Lock
- Preserve BUILD-19 deterministic domain semantics and all existing API/storage boundaries.
- BUILD-20 changes should be UX/product-experience focused (hierarchy, guidance, visual consistency, responsive clarity), not backend capability expansion.
- Keep existing local E2E IDs and coverage intent unchanged; update assertions only when UX structure changes legitimately.
- Preference and recovery messaging must stay truthful and explicit (no fabricated AI behavior, no automatic recovery apply semantics).

## BUILD-21 Lock
- Preserve BUILD-20 architecture/contracts and all deterministic planning/scoring/recovery/workspace behavior.
- Evaluate screenshot/pixel tooling explicitly before adding dependencies; do not add visual tooling by default.
- If screenshot tooling adds disproportionate maintenance burden under ₹0 constraints, prefer zero-dependency responsive/interaction validation and document limitations honestly.
- Keep local E2E runner semantics unchanged, including fail-fast backend-unreachable behavior with non-zero exit.

## BUILD-22 Lock
- Preserve BUILD-21 architecture/contracts and all deterministic planning/scoring/recovery/workspace behavior.
- Evaluate screenshot/pixel tooling explicitly before adding dependencies; do not add visual tooling by default.
- If screenshot tooling adds disproportionate maintenance burden under ₹0 constraints, prefer zero-dependency responsive/interaction validation and document limitations honestly.
- Keep local E2E runner semantics unchanged, including fail-fast backend-unreachable behavior with non-zero exit.

## BUILD-23 Lock
- Decision Brief must be deterministic and derived only from canonical planner/preference/comparison outputs.
- Do not introduce a second scoring engine; reuse existing canonical preference score and eligibility semantics.
- Hard-constraint violations must block positive recommendation framing (`INELIGIBLE` state is explicit).
- Trade-off statements must reference valid deterministic comparators only (cost, duration, stops, preference score).
- Baseline context must be explicit: valid baseline comparison only when comparable context exists, otherwise no-baseline state.
- Preserve API and persistence contracts; prefer deriving Decision Brief at render-time rather than persisting stale computed summaries.
- No AI/LLM runtime, no paid dependency, no architecture rewrite.

## BUILD-24 Lock
- Preserve BUILD-23 architecture/contracts and deterministic planning/scoring/recovery/workspace behavior.
- Deepen baseline continuity by reusing legitimate saved/workspace context; do not fabricate baseline values.
- Decision Brief baseline states must be explicit and safe (`NO_BASELINE`, `AVAILABLE`, `UNAVAILABLE`, `INCOMPATIBLE`).
- Restore continues to recalculate through canonical planner APIs; persisted snapshots never override current computed metrics.
- Mixed journey-type protection remains unchanged; baseline/trade-off comparisons only use valid comparable data.
- No schema-breaking persistence changes, no API-breaking changes, no dependency growth, no AI runtime additions.

## BUILD-39 Lock
- BUILD-39 real-data scope is intentionally narrow: weather context only.
- Additive endpoint: `POST /api/v1/trips/weather-context`.
- Provider chain remains explicit: API route -> `WeatherContextService` -> `WeatherProvider`.
- Live provider path: `OpenMeteoWeatherProvider`; deterministic `DemoWeatherProvider` fallback must remain explicitly labeled.
- Weather responses must include provenance (`source`, `data_status`, `freshness`, `retrieved_at`) and warnings.
- Do not let weather failures break core trip planning flow.
- Keep normal unit/integration/frontend test suites deterministic and independent from live provider uptime.

## BUILD-40 Lock
- BUILD-40 adds destination discovery as an additive flow: `POST /api/v1/destinations/search`.
- Provider chain remains explicit: API route -> `DestinationDiscoveryService` -> `DestinationProvider`.
- Real provider path is Nominatim; do not bypass backend by calling external provider directly from frontend.
- Destination payloads must be normalized and deduplicated deterministically before reaching UI.
- `Plan this destination` must prefill existing planner flow; do not create a second planning engine.
- No fake destination fallback should be presented as live provider data.
- Live provider E2E discovery scenarios are optional/opt-in to protect deterministic default test runs.

## BUILD-42 Lock
- OpenStreetMap map integration is implemented in itinerary UX via `Leaflet` + `react-leaflet` with required attribution.
- Map behavior must remain synchronized with canonical itinerary state (day filters, selected stop focus, timeline highlighting).
- Geographic metrics are deterministic and coordinate-based only (sequence distance, spread, cluster count, possible backtracking).
- Straight-line sequence is not routing; do not claim walking/driving durations without real routing provider data.
- If coordinates are missing, surface explicit map limitations; do not fabricate markers or routes.

## BUILD-43 Lock
- Flight/hotel provider wiring remains behind `build_flight_provider` and `build_hotel_provider`; no UI/provider bypass.
- Provider mode labels must be truthful: `DEMO`, `LIVE`, `SANDBOX` (sandbox is never labeled live).
- Missing credentials or disabled fallback must surface actionable unavailable states, not silent fake-live data.
- Sorting/filter controls must be deterministic and map directly to available normalized fields.
- Trip planning, preference scoring, and Decision Brief remain canonical; BUILD-43 must not add a competing scoring engine.

## BUILD-44 Lock
- Home/Landing changes remain frontend-first and must preserve existing API/service/provider boundaries.
- Home quick-start controls may prefill planner state but must route users into the real planner workflow.
- No fake product claims on Home: no booking confirmation, no fabricated live indicators, no synthetic trust metrics.
- Compare/workspace/itinerary-map discoverability should use existing journeys; do not add duplicate engines or new backend contracts.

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
