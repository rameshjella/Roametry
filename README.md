# Roametry

Roametry is an intelligent travel-planning application focused on explainable, personalized, and adaptable trip planning.

## Current Status
BUILD-44 upgrades the Home/Landing experience into a stronger product front door with direct, truthful entry into planning, discovery, comparison, workspace, and itinerary-map flows.

Release status: product development has resumed with a narrow real-data focus (no architecture rewrite).

Current decision state: `READY_FOR_BUILD_45`.

Roametry now includes deterministic single-destination and multi-city planning,
what-if scenario analysis, local-first decision continuity, preference-aware
planning, bounded constraint recovery with structured diagnostics, and a
traceable local quality-gate E2E suite:

React UI -> API client -> FastAPI API -> MultiCityPlanningService + TripPlanningService + TripScenarioService + TripConstraintRecoveryService orchestration boundaries -> FlightSearchService + HotelSearchService -> provider boundaries -> deterministic trip composition -> deep comparison and what-if analysis -> local Decision Workspace save/restore/recalculate.

## What BUILD-39 Implements
- Adds a new real-data weather context slice using Open-Meteo behind provider boundaries (`WeatherContextService` + `WeatherProvider` + `OpenMeteoWeatherProvider`).
- Adds bounded in-memory cache + timeout-safe provider behavior for ₹0 rate-limit safety.
- Adds truthful provenance in weather responses (`LIVE`, `DEMO`, `UNAVAILABLE`) with retrieval metadata and warnings.
- Adds explicit fallback behavior: live weather failure degrades to clearly labeled demo weather context (never silently mixed).
- Integrates weather context into the Trip Planning user journey with loading, unavailable, API-error, and retry UI states.
- Preserves deterministic planner/ranking/recovery/workspace behavior and existing API contracts; weather endpoint is additive (`POST /api/v1/trips/weather-context`).

## What BUILD-40 Implements
- Adds a dedicated Destination Discovery user journey in `frontend/src/features/destinationDiscovery/DestinationDiscoveryPanel.tsx`.
- Adds real destination search endpoint `POST /api/v1/destinations/search` through backend provider boundaries.
- Integrates OpenStreetMap Nominatim provider through `DestinationDiscoveryService` and `DestinationProvider` abstraction.
- Normalizes provider records into canonical destination contracts with deterministic deduplication and ordering.
- Preserves provenance and freshness metadata (`source_mode`, `provider_name`, `retrieved_at`, `freshness`) on destination responses.
- Adds planner handoff: `Plan this destination` pre-populates the existing single-trip planner (no second planner introduced).
- Adds user-safe unavailable/no-result/loading states with no fake destination fallback masquerading as live data.

## What BUILD-42 Implements
- Adds an OpenStreetMap tile map experience in itinerary build flow using `Leaflet` + `react-leaflet`.
- Keeps architecture boundaries intact: map UI consumes canonical itinerary data already produced by existing planner and provider paths.
- Synchronizes itinerary and map interactions: day filtering, stop selection, and map-focused stop details from shared itinerary state.
- Adds deterministic geographic analysis (cluster count, sequence distance, spread, and possible backtracking) from real coordinates only.
- Adds explicit geographic states for unavailable/partial/no-coordinate conditions; no fabricated coordinates or route-time claims.
- Adds map attribution required by OpenStreetMap tiles and preserves source provenance in selected-place details.

## What BUILD-43 Implements
- Adds optional Amadeus Self-Service sandbox providers for flights and hotels behind existing provider boundaries.
- Preserves deterministic demo providers as explicit fallback, with configurable fallback-disable behavior.
- Adds explicit provider-unavailable messaging when sandbox credentials/config are missing and fallback is disabled.
- Adds richer flight/hotel provenance (`DEMO`, `LIVE`, `SANDBOX`) plus retrieval timestamp metadata.
- Adds deterministic in-UI sorting and filtering controls for flight and hotel search results.
- Keeps trip-planning, Decision Brief, itinerary, workspace, and map flows on canonical contracts (no second planning engine).

## What BUILD-44 Implements
- Redesigns `frontend/src/app/App.tsx` Home experience around first-use clarity: what Roametry does, where data trust comes from, and where to start.
- Adds a concise Home quick-start form that transfers user intent into the real `TripPlanningForm` (no fake landing submission).
- Expands top-level navigation to expose core product actions (`Plan`, `Compare`, `Explore`, `Workspace`, `Itinerary`) without introducing new routes or duplicate engines.
- Makes itinerary/map discoverability explicit from Home using direct jump points into existing build-trip and map-enabled itinerary flow.
- Preserves real-data truthfulness: Home copy explicitly avoids booking claims and relies on existing source badges (`DEMO`/`SANDBOX`/`LIVE`) in feature surfaces.
- Adds focused Home/front-door coverage in App tests and responsive contracts, plus local-E2E Home handoff scenario coverage under existing environment gate rules.

## What BUILD-26 Implements
- Product reality reset focused on usefulness and first-impression clarity, not additional validation-only scope.
- Stronger entry experience in `frontend/src/app/App.tsx`: explicit product promise, primary CTAs, and a clear `Plan -> Refine -> Decide -> Revisit` journey strip.
- Coherent information architecture: primary planning surfaces grouped with clearer use-context, workspace/decision flow reframed for commitment, and domain tools positioned as secondary exploration.
- Visual hierarchy uplift across shared styles (`frontend/src/styles/global.css`, `frontend/src/styles/tokens.css`) with improved spacing, action prominence, and desktop information density.
- Decision continuity clarity upgraded via deterministic "Next step" guidance in the Decision Brief and stronger primary action hierarchy in Decision Workspace cards/empty state.
- Full matrix revalidated: backend tests passing, integration tests passing, frontend tests passing, live local E2E `22/22` passing, and backend-unreachable failure semantics preserved (`exit code 1`, explicit message).
- No API contract changes, no persistence/schema changes, no deterministic-domain logic rewrites, and no dependency additions.

## What BUILD-25 Implements
- Release-evidence closure for BUILD-24 baseline-continuity work with conclusive post-fix execution capture.
- Full live local E2E inventory now captured green in one run (`22/22`), including `E2E-F04`, `E2E-F06`, and `E2E-F08`.
- Backend-unreachable local E2E failure semantics revalidated (`exit code 1`, explicit message, no false PASS).
- No API contract changes, persistence schema changes, architecture rewrites, or dependency additions.

## What BUILD-23 Implements
- Deterministic Trip Decision Brief using canonical planning and preference-evaluation data (no AI/LLM runtime).
- Explicit primary decision signals (preference match, cost, speed, stops, balanced fit, or ineligible) with stable tie-break behavior.
- Evidence-based reasons and deterministic trade-off statements from valid comparators only.
- Safe baseline handling: no-baseline state is explicit when baseline context is unavailable.
- Decision Brief integration across single-trip results, multi-city results, and Decision Workspace saved-scenario comparison.
- Additive BUILD-23 live local E2E scenarios (`E2E-F01`, `E2E-F02`, `E2E-F03`, `E2E-F05`, `E2E-F07`) while preserving existing scenarios.

## What BUILD-22 Implements
- Visual-confidence and responsive-validation hardening over BUILD-21 without changing domain behavior, architecture, contracts, or deterministic logic.
- Explicit tooling decision to avoid adding screenshot/pixel regression dependencies in BUILD-22 due maintenance burden under ₹0 constraints.
- Zero-dependency responsive interaction contract tests for Decision Workspace across representative desktop/tablet/mobile viewports.
- Additional shared CSS hardening for touch-target consistency, tablet readability, and dialog overscroll containment.
- Full backend/frontend/integration/live E2E matrix remains passing with preserved 14/14 live scenario coverage and fail-fast backend-unreachable semantics.

## What BUILD-20 Implements
- Product-experience elevation over BUILD-19 with no architecture rewrite and no domain-capability expansion.
- App entry now presents an explicit journey map (`plan -> expand -> decide -> explore`) for faster first-use comprehension and demo storytelling.
- Major surfaces are grouped by decision flow with clearer context and next-step guidance.
- Preference intent wording is clarified so `Must`, `Prefer`, and `Avoid` semantics are easier to understand at a glance.
- Decision Workspace and recovery surfaces retain deterministic semantics while improving action clarity and scanability.
- Full backend/frontend/integration/live E2E matrix remains passing with preserved named E2E scenarios.

## What BUILD-19 Implements
- Evidence-driven product hardening over BUILD-18 with no architecture or contract rewrite.
- Complete matrix rerun for backend, frontend, integration, live local E2E, and explicit backend-unreachable failure semantics.
- Local E2E runner failure output is hardened to remain explicit and non-zero while avoiding noisy script stack-trace output for expected backend-unreachable paths.
- Existing named live scenarios `E2E-A01` through `E2E-E03` and `E2E-C02` remain passing for deterministic demo reliability.
- Acceptance (`AC-19-*`) and quality gate (`GATE-01..GATE-17`) evidence is captured in `docs/PHASE_LEDGER.md`.

## What BUILD-18 Implements
- Product-quality and demo hardening over existing BUILD-17 behavior (no architecture rewrite).
- New live local E2E scenario `E2E-C02` validates mixed journey-type compare protection in the unified Decision Workspace.
- Live mixed-selection recovery is verified: user can return to valid same-type comparison without state corruption.
- Unsupported recovery pinpoint fallback remains deterministic and safe through layered unit/integration/UI evidence when live triggering is non-practical with canonical demo data.
- Full backend/frontend/integration/live local E2E reruns are captured as release-quality evidence.

## What BUILD-17 Implements
- Named local E2E scenarios with stable IDs for foundation, planning, workspace, multi-city, and recovery journeys.
- GIVEN/WHEN/THEN-aligned customer-journey E2E coverage over the real local backend path.
- Explicitly traceable local quality-gate execution through `scripts/run-local-e2e.ps1`.
- E2E suite granularity improved from broad bundled flows to finer scenario-level validation.
- BUILD-03 through BUILD-16 regression-safe validation retained.

## What BUILD-16 Implements
- Structured deterministic recovery diagnostics for single-trip and multi-city flows.
- Multi-city affected-scope identification for leg/stay/multiple-entity/journey-wide cases when canonical data supports precision.
- Truthful diagnostic fallback to broader scope (`Journey-wide`) when exact offender scope is unsupported.
- Backward-compatible recovery contract extension (`suggestions[].diagnostic`) while preserving BUILD-15 fields.
- Local live E2E activation path via `scripts/run-local-e2e.ps1` with backend health verification and explicit failure on unreachable backend.

## What BUILD-12 Implements
- Backward-compatible Decision Workspace schema evolution with explicit planning type (`SINGLE_TRIP` / `MULTI_CITY`).
- Multi-city decisions now save via the existing repository abstraction (no new persistence architecture).
- Multi-city restores reconstruct canonical request state and recalculate through `POST /api/v1/trips/multi-city/plan`.
- Legacy BUILD-08/09/10 saved single-trip records are migrated safely at read-time and remain usable.
- Saved-scenario comparison remains deterministic and now supports multi-city fields (route, leg/stay count) for same-type comparisons.
- Incompatible comparison selection across planning types is blocked with explicit messaging.
- Decision snapshots stay compact (canonical request + adjustments + selected option ids + small summary), without persisting provider payload arrays.

## What BUILD-11 Implements
- Multi-city journey planning endpoint: `POST /api/v1/trips/multi-city/plan`.
- Canonical multi-city request model with ordered legs/stays and deterministic pre-search validation.
- Deterministic continuity/date/stay compatibility checks with structured validation errors.
- Bounded journey composition over top flight/hotel candidates per leg/stay (predictable runtime).
- Transparent additive pricing across the full journey (transportation + accommodation).
- Deterministic priority ranking (`LOWEST_COST`, `BALANCED`, `COMFORT`, `BEST_VALUE`) with explicit tie-breakers.
- Partial/empty result handling with leg/stay domain outcomes and truthful demo provenance.
- Dedicated React Multi-City Journey Planner with journey editing, loading/empty/error states, and mobile-safe cards.

## What BUILD-10 Implements
- Decision Accelerator quick presets in saved-scenario comparison: Lowest Cost, Best Balance, Comfort, and Best Value when canonical VALUE fit data exists.
- Deterministic preset ranking with explicit tie-breakers (no random or position-based winners).
- Session baseline memory behind a dedicated repository abstraction using browser session storage.
- Compact decision summary strip that surfaces cheapest, best balance, most comfortable, baseline, cost spread, and major trade-off.
- Improved "what changed" language for baseline comparisons (cost, traveler/room, priority, budget, fit, and relevant trip-level differences).
- Clear deterministic decision signals rendered directly on comparison cards.
- Mobile-first comparison refinements for stacked cards and no horizontal overflow.
- No backend persistence, no API contract changes, no LLM/agent dependencies.

## What BUILD-09 Implements
- Decision Intelligence Workspace controls: search, group, filter, and sort for saved decisions.
- Grouping modes: none, destination, priority.
- Deterministic local filtering by destination, priority, trip type, budget presence, and modified state.
- Deterministic sorting by updated/created time, estimated total, and name.
- Improved saved-scenario compare flow with explicit baseline selection and compact deterministic difference indicators.
- Polished no-match/empty states and refined mobile-friendly card hierarchy.

## What BUILD-08 Implements
- Local-first Decision Workspace with browser-local persistence behind a repository abstraction.
- Save scenario flow with default naming, custom naming, validation, and duplicate-name handling.
- Saved scenario list with decision metadata (route, dates, travelers/rooms, priority, budget, estimated total, fit).
- Restore flow that reconstructs planning/scenario state through existing API endpoints.
- Non-destructive modified-state model with explicit `Save scenario`, `Update saved scenario`, and `Discard changes` controls.
- Rename and delete flows with intentional interactions and safe cancellation paths.
- Saved-scenario comparison (up to 3) with deterministic difference summaries.
- Malformed/local-storage failure handling that degrades gracefully without breaking trip planning.

## What BUILD-07 Implements
- TripOption selection for deep comparison (max 3) with keyboard-accessible state.
- Dedicated deep comparison workspace with trip, flight, stay, cost, fit, and provenance dimensions.
- Deterministic scenario controls: travelers, rooms, budget limit, and priority (`LOWEST_COST`, `BALANCED`, `COMFORT`).
- FastAPI versioned endpoint: `POST /api/v1/trips/scenario`.
- Application-level scenario orchestration via `TripScenarioService` (no provider/direct domain coupling).
- Original-vs-adjusted delta outputs (total change, ranking change, fit change, deterministic reason bullets).
- Decision signals derived from canonical data (lowest total, shortest flight, fewest stops, lowest hotel cost, comfort).
- Reset scenario flow preserving original BUILD-06 plan results.

## Locked Architecture
- Frontend: React + TypeScript (`frontend/`)
- Backend/API boundary: Python FastAPI (`app.main:app`)
- Internal style: API-first modular monolith
- Rules: domain/application logic remains UI-framework independent

## What BUILD-06 Implements
- Dedicated Trip Planning UI where the user enters trip details once.
- FastAPI versioned endpoint: `POST /api/v1/trips/plan`.
- Application-level orchestration via `TripPlanningService`.
- Domain independence preserved: TripPlanningService calls `FlightSearchService` and `HotelSearchService`; no flight-hotel direct coupling.
- Canonical trip contracts: `TripPlanningRequest`, `TripPlanningResponse`, and `TripOption`.
- Deterministic bounded combination strategy (top 3 flights + top 3 hotels, max 5 trip options).
- Transparent pricing breakdown (`flight_total`, `hotel_total`, `estimated_trip_total`) with explicit estimate semantics.
- Deterministic trip-fit labels and explanation bullets.
- Partial-result handling (`PARTIAL_SUCCESS`) with truthful domain outcome messages.
- Explicit trip-level provenance and demo transparency language.
- Preserved BUILD-05 hotel discovery, BUILD-04 flight discovery, and BUILD-03 planning preview.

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
- No booking/payment/authentication.
- No database persistence.
- No LLM or agent framework integration.

## MVP Scope and Non-Goals (Release Freeze)
- Scope: deterministic trip planning, multi-city planning, scenario comparison, local-first decision workspace, itinerary/timeline/trip brief, and explicit recovery flows.
- Non-goals: booking/ticketing, transaction confirmations, paid provider integrations, cross-device sync, and AI-runtime-generated recommendations.
- Architecture: React frontend + FastAPI API boundary + modular application services + provider interfaces.
- Budget constraint: designed to run under `INR 0` operating assumptions (no paid infrastructure requirements introduced by the app itself).

## Provenance and Data-Truth Notes
- Demo travel options come from deterministic sample providers and are clearly marked as demo/trusted sample data.
- Pricing/totals are planning estimates and must not be interpreted as booking confirmations.
- Trip brief output is planning guidance, not an airline/hotel reservation artifact.
- Restore/recalculate paths replay canonical planning requests to avoid stale fabricated outcomes.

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
- `ROAMETRY_REAL_DATA_ENABLED` (set `true` to enable configured real/sandbox providers)
- `ROAMETRY_FLIGHT_PROVIDER` (default `demo`)
- `ROAMETRY_HOTEL_PROVIDER` (default `demo`)
- `ROAMETRY_FLIGHT_DEMO_FALLBACK_ENABLED` (default `true`)
- `ROAMETRY_HOTEL_DEMO_FALLBACK_ENABLED` (default `true`)
- `ROAMETRY_AMADEUS_BASE_URL` (default `https://test.api.amadeus.com`)
- `ROAMETRY_AMADEUS_CLIENT_ID` (required for Amadeus sandbox flight/hotel mode)
- `ROAMETRY_AMADEUS_CLIENT_SECRET` (required for Amadeus sandbox flight/hotel mode)
- `ROAMETRY_AMADEUS_TIMEOUT_SECONDS` (default `8`)
- `ROAMETRY_AMADEUS_CACHE_TTL_SECONDS` (default `300`)
- `ROAMETRY_AMADEUS_CACHE_MAX_ENTRIES` (default `128`)
- `ROAMETRY_WEATHER_PROVIDER` (default `open_meteo`)
- `ROAMETRY_WEATHER_BASE_URL` (default `https://api.open-meteo.com/v1/forecast`)
- `ROAMETRY_WEATHER_TIMEOUT_SECONDS` (default `4`)
- `ROAMETRY_WEATHER_CACHE_TTL_SECONDS` (default `900`)
- `ROAMETRY_WEATHER_CACHE_MAX_ENTRIES` (default `128`)
- `ROAMETRY_WEATHER_DEMO_FALLBACK_ENABLED` (default `true`)
- `ROAMETRY_DESTINATION_PROVIDER` (default `nominatim`)
- `ROAMETRY_DESTINATION_BASE_URL` (default `https://nominatim.openstreetmap.org/search`)
- `ROAMETRY_DESTINATION_TIMEOUT_SECONDS` (default `5`)
- `ROAMETRY_DESTINATION_CACHE_TTL_SECONDS` (default `300`)
- `ROAMETRY_DESTINATION_CACHE_MAX_ENTRIES` (default `128`)
- `ROAMETRY_DESTINATION_MIN_QUERY_LENGTH` (default `2`)
- `ROAMETRY_DESTINATION_DEFAULT_LIMIT` (default `8`)
- `ROAMETRY_DESTINATION_MAX_LIMIT` (default `10`)
- `ROAMETRY_DESTINATION_USER_AGENT` (default `Roametry-BUILD-40/1.0 (local)`)
- `ROAMETRY_APP_TITLE`
- `ROAMETRY_TAGLINE`
- `ROAMETRY_ALLOWED_ORIGINS`

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` if needed:
- `VITE_API_BASE_URL` (default `http://127.0.0.1:8000`)
- `VITE_REAL_DATA_ENABLED` (default `false`; set `true` to request weather context)

## Run Locally
### Start both backend and frontend with one command (recommended)
Windows (PowerShell, same terminal window - no extra PowerShell windows opened):
```powershell
./start.ps1
```

Linux/macOS:
```bash
./start.sh
```

The startup script runs:
- FastAPI at `http://127.0.0.1:8000`
- React/Vite at `http://127.0.0.1:5173`

Press `Ctrl+C` in the script terminal to stop both processes started by the script.

Quick startup verification (starts both services, checks readiness, then exits):
```powershell
./start.ps1 -ProbeOnly
```

### Optional quick checks (in another terminal)
```powershell
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/health | Select-Object -ExpandProperty Content
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5173/ | Select-Object StatusCode
```

### Start manually (fallback)
Start backend:
```powershell
python -m uvicorn app.main:app --reload
```

Start frontend:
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
- `POST /api/v1/trips/plan`
- `POST /api/v1/trips/plan-with-preferences`
- `POST /api/v1/trips/scenario`
- `POST /api/v1/trips/multi-city/plan`
- `POST /api/v1/trips/multi-city/plan-with-preferences`
- `POST /api/v1/trips/recovery`
- `POST /api/v1/destinations/search`

## Run Live Local E2E
Use the explicit local E2E command path (keeps gating in place and fails clearly if backend is unreachable):

```powershell
./scripts/run-local-e2e.ps1 -StartBackend
```

If backend is already running:

```powershell
./scripts/run-local-e2e.ps1
```

This command sets:
- `ROAMETRY_RUN_LOCAL_E2E=true`
- `ROAMETRY_E2E_BACKEND_URL=http://127.0.0.1:8000` (default)

Current local quality-gate E2E scenarios are emitted as named IDs (for example `E2E-A01`, `E2E-C02`, `E2E-E02`) by `frontend/src/app/App.e2e.local.test.tsx`.

## Run Tests
### Backend tests
```powershell
python -m pytest
```

### Backend integration tests
```powershell
python -m pytest tests/integration
```

### Frontend tests
```powershell
Set-Location frontend
npm run test
```

### Full local release validation (recommended)
```powershell
python -u -m pytest -q -rA
python -u -m pytest -q tests/integration -rA
npm --prefix frontend run test
./scripts/run-local-e2e.ps1 -StartBackend
```

### BUILD-39 weather-context focused validation
```powershell
python -u -m pytest -q tests/unit/test_weather_context_service.py tests/unit/test_open_meteo_weather_provider.py tests/integration/test_trip_planning_api.py
npm --prefix frontend run test -- --run src/features/tripPlanning/TripPlanningForm.realData.test.tsx
```

### BUILD-40 destination-discovery focused validation
```powershell
python -u -m pytest -q tests/unit/test_destination_discovery_service.py tests/unit/test_nominatim_destination_provider.py tests/integration/test_destination_discovery_api.py
npm --prefix frontend run test -- --run src/features/destinationDiscovery/DestinationDiscoveryPanel.test.tsx src/app/App.destinationDiscovery.test.tsx
```

Optional live provider E2E discovery scenario (opt-in):
```powershell
$env:ROAMETRY_RUN_REAL_DESTINATION_E2E = "true"
./scripts/run-local-e2e.ps1 -StartBackend
```

### Backend-unreachable failure semantics check
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553
```

## Project Structure
- `app/` backend API boundary, application services, models, providers.
- `frontend/` React + TypeScript UI app.
- `tests/` backend unit/integration/ui Python tests.
- `docs/` product/architecture/decision/governance/ledger documents.
- `data/` demo/cache placeholders.

## Demo Journey
- See `docs/DEMO_JOURNEY_BUILD35.md` for a 3-5 minute script that follows the full product path: HOME -> PLAN -> EXPLORE -> DECIDE -> SAVE -> BUILD TRIP -> TIMELINE -> TRIP BRIEF.

## Roadmap State
- BUILD-40 introduces real destination discovery and extends the real-data correction track started in BUILD-39.
- Continue product-value-first builds: prioritize truthful real-data capabilities and preserve deterministic planner reliability.
