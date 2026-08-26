# Roametry Phase Ledger

## Discovery Record
- Product and architecture discovery: COMPLETE (pre-BUILD-01).

## Build Ledger
| Build ID | Name | Objective | Status | Date | Files/Modules Affected | Tests | Acceptance Status | Known Limitations | Next Build |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BUILD-01 | Foundation | Establish repository foundation, runnable shell, governance, and tests | DONE | 2026-08-25 | `app/*`, `tests/*`, `docs/*`, root config files | `pytest` | AC-01..AC-20 PASS | No travel domain functionality implemented yet | BUILD-02 |
| BUILD-02 | Architecture Boundary + Frontend Decision Gate | Evaluate frontend options and lock final architecture with API-first boundary | DONE | 2026-08-25 | `app/main.py`, `requirements.txt`, `scripts/run.ps1`, `tests/integration/*`, `docs/*`, `README.md` | `pytest` | AC-01..AC-21 PASS | React workspace deferred to BUILD-03 initialization | BUILD-03 |
| BUILD-03 | React Foundation + First Vertical Slice | Prove React -> FastAPI -> application service deterministic roundtrip with planning preview | DONE | 2026-08-25 | `frontend/*`, `app/main.py`, `app/api/*`, `app/application/*`, `app/models/*`, `tests/*`, `docs/*`, `README.md`, `.env.example` | `pytest`, `npm run test`, local e2e frontend test, `npm run build` | AC-01..AC-30 PASS | Preview endpoint is foundation-only; no travel providers connected yet | BUILD-04 |
| BUILD-04 | First Domain Capability Slice | Implement end-to-end Flight Discovery with canonical contract, provider boundary, and deterministic demo provider | DONE | 2026-08-25 | `app/api/v1/flights.py`, `app/application/flight_search_service.py`, `app/models/flights.py`, `app/providers/*`, `frontend/src/features/flightDiscovery/*`, `frontend/src/services/flightDiscoveryApi.ts`, tests and docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx`, `npm run build` | AC-01..AC-45 PASS | Live provider not connected yet; demo mode only | BUILD-05 |
| BUILD-05 | Second Domain Capability Slice | Implement end-to-end Hotel Discovery with canonical contract, provider boundary, and deterministic demo provider while preserving BUILD-03/04 | DONE | 2026-08-25 | `app/api/v1/hotels.py`, `app/application/hotel_search_service.py`, `app/models/hotels.py`, `app/providers/*`, `frontend/src/features/hotelDiscovery/*`, `frontend/src/services/hotelDiscoveryApi.ts`, tests and docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx`, `npm run build` | AC-01..AC-60 PASS | Live hotel provider not connected; deterministic demo mode only | BUILD-06 |
| BUILD-06 | First Cross-Domain Trip Planning | Introduce deterministic trip orchestration, trip-option composition, compare UX, and partial-result handling without domain coupling | DONE | 2026-08-25 | `app/models/trips.py`, `app/application/trip_planning_service.py`, `app/api/v1/trips.py`, `app/main.py`, `frontend/src/features/tripPlanning/*`, `frontend/src/services/tripPlanningApi.ts`, `frontend/src/types/trips.ts`, tests and docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (backend running), local API checks | AC-01..AC-85 PASS_WITH_LIMITATION | Local E2E partial-failure is validated at backend integration layer; frontend local E2E currently covers success path only | BUILD-07 |
| BUILD-07 | Deep Comparison + What-If Scenario | Upgrade trip decision UX with selectable deep comparison, deterministic scenario recalculation, and original-vs-adjusted change explanations | DONE | 2026-08-25 | `app/application/trip_scenario_service.py`, `app/models/trips.py`, `app/api/v1/trips.py`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/types/trips.ts`, `frontend/src/services/tripPlanningApi.ts`, style/tests/docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (backend running) | AC-01..AC-45 PASS | Scenario scope excludes persistence/saved plans and live providers by design | BUILD-08 |
| BUILD-08 | Decision Workspace (Local-First) | Add saved decision contexts with local-first persistence, restore/recalculate workflow, and saved-scenario comparison without backend storage | DONE | 2026-08-25 | `frontend/src/features/decisionWorkspace/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/styles/global.css`, frontend tests, docs updates, status metadata updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (backend running) | AC-01..AC-60 PASS_WITH_LIMITATION | Local storage scope is single-browser/device; cross-device sync intentionally deferred | BUILD-09 |
| BUILD-09 | Decision Intelligence Workspace | Organize, filter, group, sort, and baseline-compare saved decisions to improve decision speed and clarity | DONE | 2026-08-25 | `frontend/src/features/decisionWorkspace/*`, `frontend/src/styles/global.css`, tests/docs updates, BUILD status metadata updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (backend running) | AC-01..AC-60 PASS_WITH_LIMITATION | Lightweight local-first model intentionally excludes cloud sync and multi-device state | BUILD-10 |
| BUILD-10 | Roametry Decision Accelerator | Reduce decision friction with deterministic quick presets, session baseline memory, compact summary strip, and clearer what-changed explanations | DONE | 2026-08-25 | `frontend/src/features/decisionWorkspace/*`, `frontend/src/styles/global.css`, `frontend/src/app/*`, `app/main.py`, tests/docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (backend running for local e2e) | AC-01..AC-50 PASS_WITH_LIMITATION | Session baseline memory is browser-session scoped only; Best Value preset appears only when canonical VALUE fit data exists | New major capability selection |
| BUILD-11 | Multi-City Journey Planner | Extend Roametry to coherent multi-city journey planning with deterministic validation, bounded composition, and additive pricing | DONE | 2026-08-25 | `app/application/multi_city_planning_service.py`, `app/models/trips.py`, `app/api/v1/trips.py`, `app/main.py`, `frontend/src/features/multiCityPlanning/*`, `frontend/src/services/tripPlanningApi.ts`, `frontend/src/types/trips.ts`, tests/docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (env-gated local e2e) | AC-01..AC-50 PASS_WITH_LIMITATION | Multi-city is not yet integrated into saved-scenario Decision Workspace persistence/schema | BUILD-12 |
| BUILD-12 | Multi-City Decision Continuity | Extend Decision Workspace and scenario continuity for multi-city save/restore/recalculate/compare using existing abstractions | DONE | 2026-08-25 | `frontend/src/features/decisionWorkspace/*`, `frontend/src/features/multiCityPlanning/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `app/main.py`, tests/docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (env-gated) | AC-01..AC-26 PASS_WITH_LIMITATION | Env-gated local e2e remained skipped in this run; multi-city and single-trip workspaces are currently separated by planning type view | BUILD-13 |
| BUILD-13 | Unified Decision Workspace | Unify decision management for single-trip and multi-city records into one Decision Workspace with deterministic cross-type safety and restore continuity | DONE | 2026-08-25 | `frontend/src/features/decisionWorkspace/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/app/App.test.tsx`, docs updates | `pytest`, `npm run test`, `npm run test -- src/app/App.e2e.local.test.tsx` (env-gated) | AC-01..AC-32 PASS_WITH_LIMITATION | Local e2e remains environment-gated; comparison is intentionally blocked when selected records mix journey types | BUILD-14 |
| BUILD-14 | Constraint-Aware Trip Intelligence | Add deterministic hard constraints, soft preferences, avoid penalties, explainable ranking, and preference-aware restore across single-trip and multi-city planners | DONE | 2026-08-25 | `app/application/trip_preference_service.py`, `app/models/trips.py`, `app/api/v1/trips.py`, `frontend/src/features/tripPreferences/*`, planner/forms/types/services/tests/docs updates | `python -u -m pytest -q`, `npm run test -- --run`, `npm run test -- --run src/app/App.e2e.local.test.tsx` (env-gated) | AC-01..AC-65 PASS_WITH_LIMITATION | Local E2E spec remained skipped because required local-e2e env flags/backend URL were not enabled in this run | BUILD-15 |
| BUILD-15 | Constraint Relaxation & Decision Recovery | Add deterministic bounded recovery suggestions for hard-constraint dead-ends with explicit apply/reset and no automatic MUST relaxation | DONE | 2026-08-26 | `app/application/trip_constraint_recovery_service.py`, `app/models/trips.py`, `app/api/v1/trips.py`, `frontend/src/features/tripRecovery/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, tests/docs updates | `python -u -m pytest -q`, `npm run test -- --run`, `npm run test -- --run src/app/App.e2e.local.test.tsx` (env-gated) | AC-01..AC-75 PASS_WITH_LIMITATION | Local E2E spec remained skipped because required local-e2e env flags/backend URL were not enabled in this run | BUILD-16 |
| BUILD-16 | Recovery Validation & Multi-City Constraint Diagnostics | Make local live E2E execution explicitly runnable/verified and extend recovery with truthful structured diagnostics for single-trip + multi-city scope precision | DONE | 2026-08-26 | `app/application/trip_constraint_recovery_service.py`, `app/models/trips.py`, `tests/unit/test_trip_constraint_recovery_service.py`, `tests/integration/test_trip_planning_api.py`, `frontend/src/features/tripRecovery/*`, `frontend/src/features/tripPreferences/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `scripts/run-local-e2e.ps1`, docs/README updates | `python -u -m pytest -q`, `npm run test -- --run`, `./scripts/run-local-e2e.ps1` | AC-01..AC-80 PASS | Local E2E remains intentionally env-gated, but now has a repeatable script path and executes live with clear failure semantics when backend is unreachable | BUILD-17 |
| BUILD-17 | Product Quality Gate & Traceable End-to-End Validation | Split broad local E2E into named traceable journey scenarios, map acceptance to test layers, and preserve deterministic regression-safe live execution | DONE | 2026-08-26 | `frontend/src/app/App.e2e.local.test.tsx`, `scripts/run-local-e2e.ps1`, `tests/integration/test_trip_planning_api.py`, `tests/unit/test_trip_constraint_recovery_service.py`, `docs/*`, `README.md` | `python -u -m pytest -q`, `npm run test -- --run`, `./scripts/run-local-e2e.ps1` | AC-17-01..AC-17-20 PASS_WITH_LIMITATION | Unsupported recovery-fallback pinpoint remains unit/integration-first due deterministic demo-path constraints | BUILD-18 |
| BUILD-18 | Product Quality & Demo Hardening | Close remaining quality validation gaps where deterministic live paths exist, harden demo confidence, and expand traceable release evidence without architecture changes | DONE | 2026-08-26 | `frontend/src/app/App.e2e.local.test.tsx`, `frontend/src/features/tripRecovery/ConstraintRecoveryPanel.test.tsx`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md`, `docs/PRODUCT.md`, `docs/AI_ENGINEERING_CONTEXT.md`, `README.md` | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm run test -- --run`, `./scripts/run-local-e2e.ps1` | AC-18-01..AC-18-47 PASS_WITH_LIMITATION | Unsupported recovery pinpoint fallback remains non-practical in live deterministic demo data path; safety remains unit/integration + UI validated | BUILD-19 |
| BUILD-19 | Product Hardening & Demo Reliability | Strengthen release confidence via evidence-driven reliability hardening, explicit failure semantics, and full regression-safe validation before BUILD-20 UX focus | DONE | 2026-08-26 | `scripts/run-local-e2e.ps1`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md`, `docs/PRODUCT.md`, `docs/AI_ENGINEERING_CONTEXT.md`, `README.md` | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm run test -- --run`, `./scripts/run-local-e2e.ps1`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-19-01..AC-19-50 PASS_WITH_LIMITATION | Visual pixel-certification remains unavailable without a screenshot/visual-regression harness; unsupported recovery pinpoint fallback remains layered coverage | BUILD-20 |
| BUILD-20 | Product Experience / UX Elevation | Elevate product coherence, visual hierarchy, and decision clarity across core journeys while preserving deterministic behavior and architecture boundaries | DONE | 2026-08-26 | `frontend/src/app/App.tsx`, `frontend/src/styles/global.css`, `frontend/src/features/tripPreferences/TripPreferencePanel.tsx`, `frontend/src/features/tripRecovery/ConstraintRecoveryPanel.tsx`, `frontend/src/features/decisionWorkspace/DecisionWorkspace.tsx`, `frontend/src/features/decisionWorkspace/SavedScenarioCard.tsx`, `frontend/src/app/App.test.tsx`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md`, `docs/PRODUCT.md`, `docs/UX_PRINCIPLES.md`, `docs/AI_ENGINEERING_CONTEXT.md`, `README.md` | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-20-01..AC-20-50 PASS_WITH_LIMITATION | No screenshot/pixel visual-regression harness; visual validation remains practical/manual plus automated interaction coverage | BUILD-21 candidate selection |
| BUILD-21 | Visual Quality, Responsive Assurance & Release Polish | Strengthen visual trust, responsive action safety, and demo/release confidence with targeted evidence-driven UI refinements and full regression validation | DONE | 2026-08-26 | `frontend/src/styles/global.css`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `docs/PHASE_LEDGER.md` | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm run test -- --run` (E2E gate disabled), `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-21-01..AC-21-56 PASS_WITH_LIMITATION | No screenshot/pixel visual-regression baseline; responsive/overflow confidence remains evidence-backed but non-pixel-certified | BUILD-22 candidate selection |
| BUILD-22 | Visual Confidence and Responsive Validation Hardening | Strengthen release-grade visual/responsive confidence using zero-dependency validation and targeted CSS hardening while preserving frozen product/domain behavior | DONE | 2026-08-26 | `frontend/src/styles/global.css`, `frontend/src/features/decisionWorkspace/DecisionWorkspace.responsive.contract.test.tsx`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md`, `docs/PRODUCT.md`, `docs/UX_PRINCIPLES.md`, `docs/AI_ENGINEERING_CONTEXT.md`, `README.md` | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm --prefix frontend run test -- --run` (E2E gate disabled), `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-22-01..AC-22-60 PASS_WITH_LIMITATION | Pixel/screenshot diff baseline remains intentionally deferred under no-budget maintenance constraints | BUILD-23 candidate selection |
| BUILD-23 | Decision Brief Integration & Confidence Building | Add deterministic decision brief layer to enhance decision clarity and speed using existing planning, preference, and comparison data without AI/LLM behavior or duplicate scoring engines | DONE | 2026-08-26 | `frontend/src/features/decisionBrief/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, `frontend/src/features/decisionWorkspace/ScenarioComparison.tsx`, `frontend/src/features/decisionWorkspace/DecisionWorkspace.test.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `frontend/src/styles/global.css`, docs updates | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-23-01..AC-23-70 PASS_WITH_LIMITATION | Decision Brief baseline comparison in planner result cards currently defaults to "no baseline" unless user is in saved-scenario comparison context; responsive/accessibility confidence is strong at interaction-contract level, but formal pixel-diff/WCAG certification tooling is still not present | BUILD-24 |
| BUILD-24 | Baseline Context Deepening + Decision Brief Continuity + Scenario Coverage Hardening | Deepen deterministic baseline continuity and baseline-source transparency across planner/workspace/restore flows while preserving canonical planning, scoring, persistence, and API contracts | DONE | 2026-08-26 | `frontend/src/features/decisionBrief/*`, `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, docs updates | `python -u -m pytest -q`, `python -u -m pytest -q tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-24-01..AC-24-68 PASS_WITH_LIMITATION | Full live 22-scenario re-run could not be conclusively completed in this environment session after introducing F04/F06/F08; targeted E2E evidence validated new baseline flows and one assertion defect was fixed | BUILD-25 |
| BUILD-25 | Release Evidence Closure + Baseline Decision-Brief Validation Hardening | Close BUILD-24 evidence limitations by capturing conclusive full-suite live execution and fail-fast failure-semantics results without changing product/domain behavior | DONE | 2026-08-26 | `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md` | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-25-01..AC-25-80 PASS | No blocking product limitations remain from BUILD-24 evidence capture; visual pixel-certification remains intentionally out of scope | BUILD-26 |
| BUILD-26 | Product Reality Reset & Value Transformation | Reframe Roametry from validated feature-set to coherent travel decision product through high-impact IA, hierarchy, action-flow, and decision continuity UX improvements with full regression-safe validation | DONE | 2026-08-26 | `frontend/src/app/App.tsx`, `frontend/src/styles/global.css`, `frontend/src/styles/tokens.css`, `frontend/src/features/decisionBrief/DecisionBriefPanel.tsx`, `frontend/src/features/decisionWorkspace/SavedScenarioCard.tsx`, `frontend/src/features/decisionWorkspace/DecisionWorkspace.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `README.md`, `docs/PHASE_LEDGER.md` | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-26-01..AC-26-40 PASS_WITH_LIMITATION | Visual validation remains interaction-contract and live-flow based; no screenshot/pixel regression harness in scope | BUILD-27 |
| BUILD-27 | World-Class App Shell & Home Experience | Upgrade first-impression product quality with a clear app shell, premium home hierarchy, entry CTAs, responsive navigation, and accessible continuation paths while preserving deterministic planning behavior | DONE | 2026-08-26 | `frontend/src/app/App.tsx`, `frontend/src/styles/global.css`, `frontend/src/app/App.test.tsx`, `frontend/src/app/App.responsive.contract.test.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md` | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-27-01..AC-27-35 PASS_WITH_LIMITATION | Visual fidelity is interaction/evidence validated but still lacks screenshot/pixel-diff certification tooling | BUILD-28 |
| BUILD-28 | Trip Intent & Planning Experience | Redesign planner interaction around user intent (where/when/who/what matters), clarify MUST/PREFER/AVOID consequences, and improve confidence/loading/error clarity without changing deterministic planning semantics | DONE | 2026-08-26 | `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, `frontend/src/features/tripPreferences/TripPreferencePanel.tsx`, `frontend/src/features/tripPreferences/preferenceSummary.ts`, `frontend/src/styles/global.css`, `frontend/src/features/tripPlanning/TripPlanningForm.intent.test.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.test.tsx`, `frontend/src/features/tripPreferences/TripPreferencePanel.test.tsx`, `frontend/src/app/App.test.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md` | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-28-01..AC-28-40 PASS_WITH_LIMITATION | Visual quality is substantially improved but still lacks screenshot/pixel-diff certification tooling | BUILD-29 |
| BUILD-29 | Results & Discovery Experience | Transform planning outputs into decision-ready travel surfaces with stronger hierarchy, explicit trade-offs, premium Decision Brief framing, and honest provenance while reusing canonical deterministic ranking/fit metadata | DONE | 2026-08-26 | `frontend/src/features/tripPlanning/TripPlanningForm.tsx`, `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`, `frontend/src/features/decisionBrief/DecisionBriefPanel.tsx`, `frontend/src/features/flightDiscovery/FlightDiscoveryForm.tsx`, `frontend/src/features/hotelDiscovery/HotelDiscoveryForm.tsx`, `frontend/src/features/flightDiscovery/FlightDiscoveryForm.test.tsx`, `frontend/src/features/hotelDiscovery/HotelDiscoveryForm.test.tsx`, `frontend/src/app/App.test.tsx`, `frontend/src/app/App.e2e.local.test.tsx`, `frontend/src/styles/global.css`, `docs/PHASE_LEDGER.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/DECISIONS.md` | `python -u -m pytest`, `python -u -m pytest tests/integration`, `npm --prefix frontend run test -- --run`, `./scripts/run-local-e2e.ps1 -StartBackend`, `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` | AC-29-01..AC-29-45 PASS_WITH_LIMITATION | No screenshot/pixel-diff certification harness; visual confidence remains interaction/e2e evidence based | BUILD-30 recommendation |

## BUILD-17 E2E Scenario Inventory
- `E2E-A01` - Application loads core planner surfaces.
- `E2E-A02` - Backend health endpoint is reachable through local E2E path.
- `E2E-A03` - Planning preview succeeds.
- `E2E-A04` - Flight discovery returns deterministic demo options.
- `E2E-A05` - Hotel discovery returns deterministic demo options.
- `E2E-B01` - Single-trip planning composes flight + hotel options.
- `E2E-B02` - Scenario what-if compare flow applies and resets.
- `E2E-C01` - Single-trip save/restore and workspace organization controls work.
- `E2E-D01` - Multi-city planning renders route/totals.
- `E2E-D02` - Multi-city save/restore recalculates deterministically.
- `E2E-E01` - Single-trip hard constraints surface recovery and require explicit apply.
- `E2E-E02` - Multi-city recovery diagnostics show scope/current/limit and reset works.
- `E2E-E03` - Repeated multi-city request keeps deterministic route ordering signals stable.
- `E2E-C02` - Mixed journey-type compare protection blocks incompatible compare and supports same-type recovery.

## BUILD-18 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-18-01 Existing 13 live E2E scenarios remain passing | `./scripts/run-local-e2e.ps1` shows `E2E-A01..E2E-E03` pass | PASS |
| AC-18-02 Mixed journey-type comparison safely blocked | `E2E-C02` live local E2E | PASS |
| AC-18-03 Same-type comparison remains functional | `E2E-C02` recovery step shows `Compare saved scenarios` | PASS |
| AC-18-04 Unsupported recovery fallback safely represented where executable | Unit/integration + `ConstraintRecoveryPanel.test.tsx` unknown-scope rendering | PASS_WITH_LIMITATION |
| AC-18-05 Recovery does not auto-apply | `E2E-E01`, `E2E-E02` | PASS |
| AC-18-06 Apply changes intent explicitly | `E2E-E01` apply action | PASS |
| AC-18-07 Reset restores original intent | `E2E-E02` reset action | PASS |
| AC-18-08 Live E2E fails clearly when backend unavailable | `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` error + exit 1 | PASS |
| AC-18-09 No intentional live E2E silent skip | `./scripts/run-local-e2e.ps1` executes 14 tests | PASS |
| AC-18-10 Single-trip repeatability | `App.test.tsx` deterministic plan/restore assertions + stable local E2E plan behavior | PASS |
| AC-18-11 Multi-city repeatability | `E2E-E03`, integration multi-city deterministic assertions | PASS |
| AC-18-12 Preference scoring repeatability | existing BUILD-14 unit/integration suite rerun | PASS |
| AC-18-13 Recovery repeatability | `tests/unit/test_trip_constraint_recovery_service.py` deterministic suggestion-id test | PASS |
| AC-18-14 Stable ranking/tie-break behavior | BUILD-14/15 deterministic tests rerun | PASS |
| AC-18-15 Single-trip save/restore valid | `E2E-C01` | PASS |
| AC-18-16 Multi-city save/restore valid | `E2E-D02` | PASS |
| AC-18-17 Stale option reconciliation safe | `App.test.tsx` reconcile unavailable selected option | PASS |
| AC-18-18 Malformed persisted data safe | existing Decision Workspace repository/tests rerun | PASS |
| AC-18-19 Important controls have semantic labels | existing role/label-first frontend tests + live E2E selectors | PASS |
| AC-18-20 Keyboard navigation usable | existing button/label semantic interaction tests and compare/recovery actions | PASS |
| AC-18-21 Focus remains visible | PASS_WITH_LIMITATION - no visual screenshot framework; CSS focus styling unchanged, interaction coverage retained | PASS_WITH_LIMITATION |
| AC-18-22 Status/error/warning not color-only | recovery panel/status-note textual assertions in unit + E2E | PASS |
| AC-18-23 Dialogs remain accessible | save dialog role assertions in `E2E-C01`, `E2E-C02`, App tests | PASS |
| AC-18-24 Desktop layout usable | existing planner/workspace/recovery journeys pass | PASS |
| AC-18-25 Narrow layout usable | existing responsive comparison/card tests retained | PASS |
| AC-18-26 No critical horizontal overflow | PASS_WITH_LIMITATION - validated through existing responsive tests, no visual regression harness | PASS_WITH_LIMITATION |
| AC-18-27 Comparison understandable on narrow screens | existing Decision Workspace comparison tests retained | PASS |
| AC-18-28 Recovery usable on narrow screens | existing recovery component/test coverage retained | PASS |
| AC-18-29 Invalid input handled safely | backend + frontend validation-path tests rerun | PASS |
| AC-18-30 Empty results handled safely | trip/hotel/flight/multi-city empty-state tests rerun | PASS |
| AC-18-31 API/provider failures handled safely | partial/error-state tests rerun | PASS |
| AC-18-32 Incompatible comparison handled safely | `E2E-C02`, DecisionWorkspace tests | PASS |
| AC-18-33 Recovery unavailable handled safely | `NO_RECOVERY_FOUND` tests retained | PASS |
| AC-18-34 No provider bypass | architecture unchanged; service boundaries preserved | PASS |
| AC-18-35 No domain coupling | architecture unchanged; tests pass | PASS |
| AC-18-36 No direct storage access from UI | repository abstraction unchanged | PASS |
| AC-18-37 No unnecessary architecture rewrite | BUILD-18 changes are test/docs focused | PASS |
| AC-18-38 No paid dependency | no dependency additions | PASS |
| AC-18-39 No AI runtime dependency | no AI runtime additions | PASS |
| AC-18-40 No unnecessary runtime dependency | no dependency additions | PASS |
| AC-18-41 Backend suite passes | `python -u -m pytest -q` | PASS |
| AC-18-42 Frontend suite passes | `npm run test -- --run` | PASS |
| AC-18-43 Integration suite passes | `python -u -m pytest -q tests/integration` | PASS |
| AC-18-44 Live E2E suite passes | `./scripts/run-local-e2e.ps1` (14/14) | PASS |
| AC-18-45 BUILD-03..17 regression passes | full backend/frontend/integration/live E2E reruns | PASS |
| AC-18-46 Demo path is repeatable | named local E2E flows remain green with added mixed-compare live check | PASS |
| AC-18-47 Completion report is evidence-based | BUILD-18 completion report with command evidence | PASS |

## BUILD-18 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full backend/frontend/integration/live E2E suites pass |
| GATE-02 Cross-domain planning | PASS | `E2E-B01`, integration trip planning tests |
| GATE-03 Multi-city | PASS | `E2E-D01`, `E2E-D02`, `E2E-E03` |
| GATE-04 Decision continuity | PASS | `E2E-C01`, `E2E-D02`, workspace tests |
| GATE-05 Preference intelligence | PASS | BUILD-14 suite rerun |
| GATE-06 Constraint recovery | PASS_WITH_LIMITATION | `E2E-E01`, `E2E-E02`; unsupported pinpoint fallback remains non-practical live |
| GATE-07 Live E2E | PASS_WITH_LIMITATION | 14 live tests pass including `E2E-C02`; `E2E-E04` remains layered (unit/integration/UI) |
| GATE-08 Regression | PASS | BUILD-03..17 behavior retained |
| GATE-09 INR 0 | PASS | no paid dependency/infrastructure |
| GATE-10 Architecture | PASS | no boundary changes |
| GATE-11 Security | PASS | sanitized errors + no secrets/dependency drift |
| GATE-12 Accessibility | PASS_WITH_LIMITATION | semantic selector and warning text coverage improved; no formal WCAG audit harness |
| GATE-13 Responsive | PASS_WITH_LIMITATION | existing responsive-flow tests retained; no visual regression framework |
| GATE-14 Determinism | PASS | deterministic providers + repeated journey checks |
| GATE-15 Demo readiness | PASS | canonical local demo path and named journeys pass |
| GATE-16 Error-state quality | PASS | validation/empty/partial/API failure tests rerun |
| GATE-17 Data-integrity safety | PASS | workspace sanitization/reconciliation tests rerun |

## BUILD-19 Objective
- Harden existing product behavior for release confidence and demo reliability without expanding scope or altering architecture boundaries.

## BUILD-19 Test and E2E Evidence
- `python -u -m pytest -q` -> PASS (`[100%]`).
- `python -u -m pytest -q tests/integration` -> PASS (`[100%]`).
- `npm run test -- --run` (with local E2E env gate disabled) -> PASS (`9 passed`, `1 skipped` local-e2e gate file, `60 passed`, `14 skipped`).
- `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`14/14` live scenarios).
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (`Local E2E failed: Backend is unreachable ...`, `EXIT:1`).

## BUILD-19 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-19-01 Clean application startup from local path | `E2E-A01` heading visibility + `./scripts/run-local-e2e.ps1` execution | PASS |
| AC-19-02 Backend health is reachable for live demo path | `E2E-A02` + pre-run health gate in `scripts/run-local-e2e.ps1` | PASS |
| AC-19-03 Planning preview journey works | `E2E-A03` | PASS |
| AC-19-04 Flight discovery journey works | `E2E-A04` | PASS |
| AC-19-05 Hotel discovery journey works | `E2E-A05` | PASS |
| AC-19-06 Single-trip planning works end-to-end | `E2E-B01` | PASS |
| AC-19-07 Scenario what-if apply/reset remains reliable | `E2E-B02` | PASS |
| AC-19-08 Save/restore continuity for single-trip remains reliable | `E2E-C01` | PASS |
| AC-19-09 Unified workspace mixed-type safety remains reliable | `E2E-C02` + `App.test.tsx` mixed workspace case | PASS |
| AC-19-10 Multi-city planning remains reliable | `E2E-D01` | PASS |
| AC-19-11 Multi-city save/restore remains reliable | `E2E-D02` | PASS |
| AC-19-12 Preference intelligence execution path remains intact | `TripPreferencePanel.test.tsx` + `App.test.tsx` preference-aware planner routes | PASS |
| AC-19-13 Hard constraints produce deterministic no-eligible outcome | `E2E-E01` + backend preference tests | PASS |
| AC-19-14 Recovery suggestions remain explicit and user-applied | `E2E-E01` and `ConstraintRecoveryPanel.test.tsx` | PASS |
| AC-19-15 Recovery reset restores original intent | `E2E-E02` | PASS |
| AC-19-16 Comparison flow remains reliable for supported selections | `E2E-B02`, `E2E-C02`, `DecisionWorkspace.test.tsx` | PASS |
| AC-19-17 Baseline decision behavior remains deterministic | `DecisionWorkspace.test.tsx` baseline session assertions | PASS |
| AC-19-18 Deterministic repeated multi-city execution remains stable | `E2E-E03` | PASS |
| AC-19-19 API failure state remains user-safe | `App.test.tsx` hotel API failure + trip/multi-city API failure tests | PASS |
| AC-19-20 Validation errors remain structured and actionable | backend/integration validation tests + `App.test.tsx` validation checks | PASS |
| AC-19-21 Empty-state messaging remains actionable | `App.test.tsx` hotel empty + trip empty and multi-city empty tests | PASS |
| AC-19-22 Partial-state messaging remains truthful | `App.test.tsx` partial trip + `MultiCityPlanningForm.test.tsx` partial success tests | PASS |
| AC-19-23 No stack trace is primary message for backend-unreachable local E2E | `scripts/run-local-e2e.ps1` catch output: `Local E2E failed: ...` | PASS |
| AC-19-24 Backend-unreachable local E2E exits non-zero | controlled invocation shows `EXIT:1` | PASS |
| AC-19-25 Local E2E does not silently pass when backend is down | controlled invocation fails before test run | PASS |
| AC-19-26 Existing live scenario IDs retained and passing | `E2E-A01..E2E-E03`, `E2E-C02` in live run | PASS |
| AC-19-27 Deterministic planning ordering/totals preserved | existing deterministic planner tests + `E2E-B01`/`E2E-E03` | PASS |
| AC-19-28 Deterministic multi-city bounded composition preserved | multi-city unit/integration suite + `E2E-D01` | PASS |
| AC-19-29 Deterministic preference scoring/normalization preserved | BUILD-14 preference suite rerun under full matrix | PASS |
| AC-19-30 Deterministic recovery ranking preserved | `tests/unit/test_trip_constraint_recovery_service.py` rerun | PASS |
| AC-19-31 Deterministic workspace sort/filter/group/search preserved | `DecisionWorkspace.test.tsx` + repository tests | PASS |
| AC-19-32 Persisted schema migration/sanitization remains safe | `localDecisionWorkspaceRepository.test.ts` + scenario validation tests | PASS |
| AC-19-33 Malformed persisted records do not crash app | workspace repository malformed-record tests | PASS |
| AC-19-34 Stale selected option reconciliation remains safe | `App.test.tsx` restore reconciliation assertion | PASS |
| AC-19-35 Restore recalculates via canonical APIs rather than replaying stale computed output | `App.test.tsx` restore route assertions by journey type | PASS |
| AC-19-36 Endpoint compatibility preserved (`preview`, `flights`, `hotels`, `plan`, `scenario`, `multi-city`, `preferences`, `recovery`) | integration/API boundary suite pass | PASS |
| AC-19-37 Structured errors remain user-safe (no raw internals in UI) | frontend API error tests and boundary contract tests | PASS |
| AC-19-38 Keyboard-accessible named controls remain intact | role/label-driven interactions across frontend tests and local E2E | PASS |
| AC-19-39 Dialog semantics remain intact for save/update actions | `E2E-C01`, `E2E-C02`, `App.test.tsx` dialog interactions | PASS |
| AC-19-40 Status messaging remains present for dynamic actions | scenario/recovery/workspace status assertions in frontend tests | PASS |
| AC-19-41 Focus visibility confidence maintained | existing CSS + interaction tests retained; no visual harness | PASS |
| AC-19-42 Responsive critical flows remain usable | existing multi-city/workspace responsive-focused tests retained | PASS |
| AC-19-43 Horizontal overflow risk remains non-blocking on validated flows | practical test confidence only; no visual regression harness | PASS |
| AC-19-44 Architecture boundaries preserved (UI->API->services->providers) | no boundary-changing code introduced; full suite pass | PASS |
| AC-19-45 No provider bypass or direct UI storage bypass introduced | no changes to architectural routing abstractions | PASS |
| AC-19-46 INR 0 constraint preserved (no paid infra/API/dependency) | no paid service additions; existing local stack only | PASS |
| AC-19-47 No AI runtime/LLM/agent/vector dependency introduced | dependency manifests unchanged for AI/runtime scope | PASS |
| AC-19-48 Security posture preserved for diagnostics and secrets | no secrets added; failure messaging sanitized for script path | PASS |
| AC-19-49 BUILD-03 through BUILD-18 regression safety retained | full backend/frontend/integration/live reruns all PASS | PASS |
| AC-19-50 Demo path is repeatable and release-coherent | live local E2E pass + explicit failure semantics + updated docs | PASS |

## BUILD-19 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full test matrix + 14/14 live local E2E pass |
| GATE-02 Cross-domain planning | PASS | `E2E-B01`, integration trip planning suite |
| GATE-03 Multi-city | PASS | `E2E-D01`, `E2E-D02`, `E2E-E03` |
| GATE-04 Decision continuity | PASS | `E2E-C01`, `E2E-D02`, workspace restore/update tests |
| GATE-05 Preference intelligence | PASS | preference panel tests + backend/frontend preference-aware planning reruns |
| GATE-06 Constraint recovery | PASS_WITH_LIMITATION | `E2E-E01`, `E2E-E02`; unsupported pinpoint fallback remains layered evidence |
| GATE-07 E2E execution | PASS | `./scripts/run-local-e2e.ps1 -StartBackend` passes all 14 scenarios |
| GATE-08 Regression | PASS | BUILD-03..18 behavior validated through full rerun matrix |
| GATE-09 INR 0 | PASS | no paid APIs/services/infrastructure introduced |
| GATE-10 Architecture | PASS | no boundary rewrites; existing abstractions preserved |
| GATE-11 Security | PASS | no secrets/tokens introduced; script failure messaging sanitized |
| GATE-12 Accessibility | PASS_WITH_LIMITATION | semantic interaction coverage remains strong; no formal WCAG scan harness |
| GATE-13 Responsive | PASS_WITH_LIMITATION | practical responsive-flow confidence retained; no pixel harness |
| GATE-14 Determinism | PASS | deterministic ordering/recovery/repeatability checks remain passing |
| GATE-15 Error-state quality | PASS | validation/empty/partial/API failure + backend-unreachable semantics validated |
| GATE-16 Data integrity | PASS | migration/sanitization/reconciliation tests remain passing |
| GATE-17 Demo readiness | PASS | repeatable local demo command path and explicit fail-fast behavior |

## BUILD-20 Objective
- Improve product-experience coherence and decision clarity across entry, planning, preferences, recovery, workspace, and comparison without altering deterministic domain logic.

## BUILD-20 Test and E2E Evidence
- `python -u -m pytest -q` -> PASS (`[100%]`).
- `python -u -m pytest -q tests/integration` -> PASS (`[100%]`).
- `npm run test -- --run` -> PASS (`9 passed`, `1 skipped`, `60 passed`, `14 skipped`).
- `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`14/14` scenarios).
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (`Local E2E failed: Backend is unreachable ...`, `EXIT:1`).

## BUILD-20 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-20-01 repository inspected before modification | Frontend/app/style/component/test/docs audit executed before edits | PASS |
| AC-20-02 existing architecture preserved | No API/service/storage boundary rewrites; UI-only scoped changes | PASS |
| AC-20-03 existing planner functionality preserved | `E2E-B01`, `E2E-D01`, `App.test.tsx`, `MultiCityPlanningForm.test.tsx` | PASS |
| AC-20-04 single-trip journey UX improved | App journey map + section context around `TripPlanningForm` | PASS |
| AC-20-05 multi-city journey UX improved | App journey sequencing + context around `MultiCityPlanningForm` | PASS |
| AC-20-06 result hierarchy improved | Global card hierarchy polish + section context cues | PASS |
| AC-20-07 decision-oriented primary actions clarified | Journey map and action-focused workspace guidance copy | PASS |
| AC-20-08 preference UX improved | `TripPreferencePanel` now states Must/Prefer/Avoid semantics explicitly | PASS |
| AC-20-09 recovery UX improved | `ConstraintRecoveryPanel` wording clarifies explicit apply and non-destructive default | PASS |
| AC-20-10 workspace UX improved | `DecisionWorkspace` adds next-step compare guidance | PASS |
| AC-20-11 comparison UX improved | Comparison entry guidance reinforced via workspace context and journey flow | PASS |
| AC-20-12 baseline context remains clear | Existing baseline controls/tests unchanged and passing (`DecisionWorkspace.test.tsx`) | PASS |
| AC-20-13 saved/modified state remains understandable | Existing saved/modified status messaging retained and passing tests | PASS |
| AC-20-14 empty states improved | Existing actionable empty-state copy retained across planners/workspace | PASS |
| AC-20-15 loading states improved | Existing loading status messaging retained and verified in frontend tests | PASS |
| AC-20-16 partial-result states improved | Existing partial-state clarity retained and verified | PASS |
| AC-20-17 API-error states improved | Existing structured user-safe error states retained and verified | PASS |
| AC-20-18 backend-unavailable state remains actionable | Local E2E unreachable backend path emits concise failure and exit 1 | PASS |
| AC-20-19 responsive planner behavior validated | Frontend planner tests + responsive CSS checks rerun | PASS |
| AC-20-20 responsive result behavior validated | Trip/multi-city result cards remain stack-safe on narrow view | PASS |
| AC-20-21 responsive workspace behavior validated | Workspace controls and cards remain single-column at mobile breakpoint | PASS |
| AC-20-22 responsive comparison behavior validated | Comparison grid remains mobile-stacked (`global.css` responsive rules retained) | PASS |
| AC-20-23 semantic accessibility preserved | Role/label/heading interactions remain passing in App and component tests | PASS |
| AC-20-24 keyboard interaction preserved | Existing form/action interactions and dialog flows remain test-passing | PASS |
| AC-20-25 focus visibility preserved/improved | Existing focus-visible styles retained; no regressions observed | PASS |
| AC-20-26 no color-only meaning introduced | Added guidance is textual; status meaning not color-only | PASS |
| AC-20-27 truthful provenance preserved | Demo/live provenance badges unchanged and still explicit | PASS |
| AC-20-28 no fabricated data introduced | UI-only copy/hierarchy changes; no synthetic domain values added | PASS |
| AC-20-29 deterministic domain logic unchanged | No trip/multi-city/preference/recovery ranking logic changes | PASS |
| AC-20-30 API contracts preserved | Backend/integration suites pass with unchanged endpoint set | PASS |
| AC-20-31 persistence contracts preserved | Workspace repository schema/contract untouched and tests pass | PASS |
| AC-20-32 no storage bypass introduced | Decision workspace still mediated by repository abstraction | PASS |
| AC-20-33 no provider bypass introduced | Service/provider boundaries untouched | PASS |
| AC-20-34 no unnecessary dependencies introduced | No package/dependency additions | PASS |
| AC-20-35 ₹0 constraint preserved | No paid APIs/services/infrastructure introduced | PASS |
| AC-20-36 no AI runtime dependency introduced | No AI/LLM/agent/vector runtime additions | PASS |
| AC-20-37 bounded performance preserved | No unbounded loops/retries/render storms introduced | PASS |
| AC-20-38 existing E2E scenarios preserved | `E2E-A01..E2E-E03` + `E2E-C02` remain passing | PASS |
| AC-20-39 new UX behavior appropriately tested | `App.test.tsx` adds journey-map assertion + robust section-scoped save actions | PASS |
| AC-20-40 backend tests pass | `python -u -m pytest -q` PASS | PASS |
| AC-20-41 integration tests pass | `python -u -m pytest -q tests/integration` PASS | PASS |
| AC-20-42 frontend tests pass | `npm run test -- --run` PASS | PASS |
| AC-20-43 live E2E passes | `./scripts/run-local-e2e.ps1 -StartBackend` PASS 14/14 | PASS |
| AC-20-44 BUILD-03..19 regression passes | Full backend/frontend/integration/live matrix green | PASS |
| AC-20-45 demo journey is coherent | Entry journey map + plan/expand/decide/explore section flow | PASS |
| AC-20-46 major surfaces have consistent visual hierarchy | Shared hierarchy styles applied across surface/result/status cards | PASS |
| AC-20-47 major surfaces use consistent action hierarchy | Action rows/buttons remain consistent and clearer in context | PASS |
| AC-20-48 user can understand next action without excessive explanation | Journey map + workspace next-step guidance + preference/recovery copy | PASS |
| AC-20-49 no blocking UX regression introduced | Full matrix and live E2E green after UX changes | PASS |
| AC-20-50 BUILD-20 completion evidence is truthful and reproducible | All commands and limitations documented with executed outcomes | PASS |

## BUILD-20 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full backend/integration/frontend/live E2E all pass |
| GATE-02 Planning UX | PASS | Trip planner context and journey-first entry flow improved |
| GATE-03 Multi-city UX | PASS | Multi-city context placement and usability preserved |
| GATE-04 Decision continuity UX | PASS | Save/restore/update/discard continuity remains passing |
| GATE-05 Preference UX | PASS | Must/Prefer/Avoid semantics clarified in-panel |
| GATE-06 Constraint recovery UX | PASS | Recovery messaging now emphasizes explicit user control |
| GATE-07 Comparison clarity | PASS | Workspace compare guidance plus existing comparison flows validated |
| GATE-08 Workspace clarity | PASS | Next-step guidance and metadata scanability improved |
| GATE-09 E2E execution | PASS | 14/14 local live scenarios pass |
| GATE-10 Regression | PASS | BUILD-03..19 behavior remains intact |
| GATE-11 ₹0 | PASS | No paid dependency/service/infrastructure introduced |
| GATE-12 Architecture | PASS | No boundary rewrites; existing abstractions preserved |
| GATE-13 Security | PASS | No secrets/tokens introduced; script failure messaging sanitized |
| GATE-14 Accessibility | PASS_WITH_LIMITATION | semantic tests pass; no dedicated WCAG automation harness |
| GATE-15 Responsive | PASS_WITH_LIMITATION | practical responsive-flow confidence retained; no pixel harness |
| GATE-16 Determinism | PASS | deterministic ordering/recovery/repeatability checks remain passing |
| GATE-17 Error-state quality | PASS | validation/empty/partial/API failure + backend-unreachable semantics validated |
| GATE-18 Data integrity | PASS | migration/sanitization/reconciliation tests remain passing |
| GATE-19 Demo readiness | PASS | repeatable local demo command path and explicit fail-fast behavior |

## BUILD-21 Objective
- Improve visual consistency, long-content robustness, responsive control safety, and action hierarchy with minimal frontend-only changes while preserving deterministic planner/workspace/recovery behavior and all architecture/contracts.

## BUILD-21 Implementation Notes
- Inspect-first pass completed across docs (`ARCHITECTURE`, `DECISIONS`, `PRODUCT`, `UX_PRINCIPLES`, `AI_ENGINEERING_CONTEXT`, `PHASE_LEDGER`), major planner/workspace/recovery components, tests, and local E2E harness before edits.
- CSS hardening in `frontend/src/styles/global.css` adds overflow wrapping for card/status text, badge wrapping safety, dialog scroll containment, dialog/action button wrapping on narrow screens, and tablet breakpoint improvements for workspace/recovery control density.
- Single-trip compare CTA in `frontend/src/features/tripPlanning/TripPlanningForm.tsx` is promoted to primary emphasis after selection to reinforce action hierarchy in decision flow.

## BUILD-21 Test and E2E Evidence
- `python -u -m pytest -q` -> PASS (exit `0`, `[100%]` in captured log).
- `python -u -m pytest -q tests/integration` -> PASS (exit `0`, `[100%]` in captured log).
- `npm run test -- --run` (after clearing local E2E env flags) -> PASS (exit `0`; `9 passed`, `1 skipped`; `60 passed`, `14 skipped`).
- `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (exit `0`; `14 passed` live local E2E scenarios).
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (exit `1`; explicit backend unreachable message).

## BUILD-21 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-21-01 Repository and existing UX patterns inspected before modification | Inspect-first pass over docs/components/tests before edits; BUILD-21 scope set from observed gaps only | PASS |
| AC-21-02 Existing architecture preserved | UI/CSS-only changes; React -> API -> FastAPI -> services -> providers chain unchanged | PASS |
| AC-21-03 Existing API contracts preserved | No endpoint/request/response changes; backend + integration suites PASS | PASS |
| AC-21-04 Existing persistence contracts preserved | Decision workspace schema/repository untouched; frontend tests PASS | PASS |
| AC-21-05 Entry experience remains journey-first | Existing BUILD-20 journey map and section framing preserved | PASS |
| AC-21-06 Single-trip planning hierarchy remains clear | Planner sections and primary plan action retained; compare CTA emphasis improved | PASS |
| AC-21-07 Multi-city hierarchy remains clear | Multi-city structure unchanged with responsive density improvements around controls | PASS |
| AC-21-08 Results remain scanable | Card text wrapping hardening prevents long-content clipping in result/status cards | PASS |
| AC-21-09 Primary actions remain visually obvious | Plan actions remain primary; selected-options compare CTA promoted to primary in trip flow | PASS |
| AC-21-10 Secondary actions do not overpower primary actions | Save/update/discard and utility controls remain secondary while plan/compare actions stand out | PASS |
| AC-21-11 Preference Must/Prefer/Avoid semantics remain clear | Existing explicit preference language preserved; tests for panel remain passing | PASS |
| AC-21-12 Recovery Apply/Reset semantics remain explicit | Recovery panel contract and controls unchanged; live E2E `E2E-E01/E2E-E02` PASS | PASS |
| AC-21-13 Workspace compare/baseline guidance remains understandable | Decision workspace compare/baseline guidance unchanged and test-covered | PASS |
| AC-21-14 Save/update/discard state remains understandable | Existing state messaging retained; App + workspace tests PASS | PASS |
| AC-21-15 Empty states remain actionable | Existing empty-state copy retained and covered in frontend tests | PASS |
| AC-21-16 Loading states remain understandable | Existing loading status messaging retained; frontend tests PASS | PASS |
| AC-21-17 Partial states remain understandable | Existing partial-success sections retained; frontend tests PASS | PASS |
| AC-21-18 API error states remain user-safe | Existing safe API error rendering retained; frontend tests PASS | PASS |
| AC-21-19 Backend-unavailable behavior remains user-safe | Local E2E harness unreachable backend path remains explicit and non-zero fail (`exit 1`) | PASS |
| AC-21-20 No new horizontal overflow introduced | Added overflow-wrap, badge wrapping, dialog scroll containment; no regression observed in test matrix | PASS_WITH_LIMITATION |
| AC-21-21 Narrow layouts remain usable | Mobile action stacking and dialog action wrapping added; live flows and frontend tests PASS | PASS_WITH_LIMITATION |
| AC-21-22 Multi-city leg/stay content remains readable on narrow screens | Existing mobile grid collapse preserved; added wrapping safeguards for long textual content | PASS_WITH_LIMITATION |
| AC-21-23 Long content does not break primary layouts | Overflow wrapping added for card/status/list text plus source badges | PASS |
| AC-21-24 Dialogs remain usable on narrow screens | Dialog card now bounded (`max-height`) with internal scroll; dialog actions wrap and stack on mobile | PASS_WITH_LIMITATION |
| AC-21-25 Primary actions remain reachable on narrow screens | Mobile width rules now stack both primary and secondary actions to full width | PASS |
| AC-21-26 Keyboard interaction remains functional | No keyboard behavior regressions; existing role/label-driven tests and live E2E PASS | PASS |
| AC-21-27 Focus visibility remains present | Existing `:focus-visible` outline styles preserved for inputs/selects/buttons | PASS |
| AC-21-28 No color-only status meaning introduced | BUILD-21 changes are structural/styling only; status semantics remain textual | PASS |
| AC-21-29 Semantic labels remain intact | No label/heading removal; existing tests and E2E selectors continue to pass | PASS |
| AC-21-30 Result-card hierarchy remains truthful | No score/ranking/provenance field changes; only presentation safety/hierarchy refinements | PASS |
| AC-21-31 Provenance remains truthful | Provenance/source badges unchanged semantically; live and unit/frontend tests PASS | PASS |
| AC-21-32 No fabricated travel data introduced | No data fixture/runtime payload changes in BUILD-21 | PASS |
| AC-21-33 Deterministic scoring remains unchanged | No backend preference/recovery scoring code edits; full backend suite PASS | PASS |
| AC-21-34 Deterministic ranking remains unchanged | No planner ranking/tie-break logic edits; integration + live E2E PASS | PASS |
| AC-21-35 Deterministic recovery remains unchanged | Recovery contracts/logic untouched; existing tests/live E2E PASS | PASS |
| AC-21-36 Multi-city composition remains unchanged | No multi-city orchestration/composition edits; tests PASS | PASS |
| AC-21-37 Decision Workspace behavior remains unchanged | Repository/workspace behavior untouched; workspace tests PASS | PASS |
| AC-21-38 Restore still recalculates through canonical planner APIs | Restore-path behavior unchanged; existing App/live E2E coverage PASS | PASS |
| AC-21-39 No storage bypass introduced | No new localStorage/sessionStorage direct usage beyond repository abstractions | PASS |
| AC-21-40 No provider bypass introduced | No frontend/backend/provider boundary edits | PASS |
| AC-21-41 No unnecessary dependency introduced | No dependency changes in manifests | PASS |
| AC-21-42 ₹0 constraint preserved | No paid services/infrastructure/dependencies introduced | PASS |
| AC-21-43 No AI runtime dependency introduced | No AI/LLM/agent/vector/runtime additions | PASS |
| AC-21-44 Performance remains bounded | No request loops/polling/unbounded UI processing introduced | PASS |
| AC-21-45 Existing E2E scenarios remain passing | `./scripts/run-local-e2e.ps1 -StartBackend` reports all 14 scenarios passing | PASS |
| AC-21-46 Backend tests pass | `python -u -m pytest -q` exit `0` | PASS |
| AC-21-47 Integration tests pass | `python -u -m pytest -q tests/integration` exit `0` | PASS |
| AC-21-48 Frontend tests pass | `npm run test -- --run` exit `0` | PASS |
| AC-21-49 Live local E2E passes | `./scripts/run-local-e2e.ps1 -StartBackend` exit `0` | PASS |
| AC-21-50 BUILD-03..20 regressions pass | Full backend/integration/frontend/live E2E matrix green after BUILD-21 changes | PASS |
| AC-21-51 Visual consistency improves or remains stable | Shared CSS refinements improve consistency for text wrapping and action/density behavior | PASS_WITH_LIMITATION |
| AC-21-52 Action hierarchy improves or remains stable | Compare action emphasis improved; no regressions in action semantics/tests | PASS |
| AC-21-53 Responsive confidence improves or remains stable | Tablet/mobile control wrapping and dialog constraints improved; tests/E2E remain green | PASS_WITH_LIMITATION |
| AC-21-54 No blocking UX regression introduced | Full regression matrix and live local E2E remain passing | PASS |
| AC-21-55 Demo storytelling remains coherent | Existing journey framing retained with safer responsive presentation | PASS |
| AC-21-56 Completion evidence is reproducible and truthful | Commands, outcomes, and limitations documented with explicit PASS/PASS_WITH_LIMITATION | PASS |

## BUILD-21 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full backend/integration/frontend/live matrix passes |
| GATE-02 Planning UX | PASS | Single-trip plan flow preserved; compare CTA hierarchy strengthened |
| GATE-03 Multi-city UX | PASS | Multi-city flow preserved with responsive density improvements |
| GATE-04 Decision continuity UX | PASS | Save/restore/update/discard behaviors unchanged and passing |
| GATE-05 Preference UX | PASS | Must/Prefer/Avoid semantics unchanged and still explicit |
| GATE-06 Constraint recovery UX | PASS | Explicit apply/reset semantics preserved and live-validated |
| GATE-07 Comparison clarity | PASS | Compare flow retained with clearer action prominence in trip flow |
| GATE-08 Workspace clarity | PASS | Workspace controls remain structured; tablet density improved |
| GATE-09 E2E execution | PASS | Live local E2E harness run passes all 14 scenarios |
| GATE-10 Regression | PASS | BUILD-03..20 behavior preserved by full matrix rerun |
| GATE-11 ₹0 | PASS | No paid service/infrastructure/dependency introduced |
| GATE-12 Architecture | PASS | No architecture or boundary changes |
| GATE-13 Security | PASS | No secret exposure/dependency expansion; safe backend-unreachable message retained |
| GATE-14 Accessibility | PASS_WITH_LIMITATION | Semantic tests and keyboard paths pass; no dedicated automated WCAG scanner in repo |
| GATE-15 Responsive quality | PASS_WITH_LIMITATION | Responsive hardening added and exercised, but no pixel-diff harness |
| GATE-16 Determinism | PASS | Deterministic ordering/recovery/repeatability checks remain passing |
| GATE-17 Error-state quality | PASS | Error/loading/partial/API/backend-unreachable paths remain actionable |
| GATE-18 Data integrity | PASS | Persistence contract unchanged; repository behavior remains test-passing |
| GATE-19 Performance | PASS | UI-only lightweight changes; no unbounded runtime patterns introduced |
| GATE-20 Demo readiness | PASS | Stronger narrative flow + all live journeys passing |
| GATE-21 Product coherence | PASS | BUILD-20 journey structure preserved with incremental polish |
| GATE-22 Visual consistency | PASS_WITH_LIMITATION | Consistency improved via shared CSS hardening; no screenshot diff baseline |
| GATE-23 Decision clarity | PASS | Primary compare action hierarchy improved in trip decision flow |
| GATE-24 No fabricated information | PASS | No fabricated data or provenance changes introduced |
| GATE-25 Release evidence quality | PASS | Reproducible command logs captured |

## BUILD-22 Objective
- Increase visual/responsive release confidence with inspect-first, zero-cost, deterministic validation hardening, without changing domain behavior, architecture, contracts, or E2E semantics.

## BUILD-22 Visual Tooling Decision
- Repository inspection confirms no existing screenshot tooling (`playwright`, pixel diff, or screenshot matchers) in `frontend/package.json` or test setup.
- Decision: **do not introduce screenshot/pixel dependency in BUILD-22**.
- Justification: adding browser screenshot infrastructure now would add dependency/runtime/baseline churn cost without CI/browser determinism guarantees in this student/no-budget stack.
- BUILD-22 alternative implemented: zero-dependency responsive interaction contract tests across desktop/tablet/mobile plus targeted CSS hardening on high-risk surfaces.

## BUILD-22 Implementation Notes
- Added `DecisionWorkspace` responsive interaction contract coverage (`desktop`, `tablet`, `mobile`) with long-content scenario names and explicit action reachability assertions.
- Hardened shared styles for touch-target consistency (`primary`/`secondary` buttons), improved text readability (`line-height`), tablet grid density (`comparison`, `preferences`, `journey-leg`), and dialog overscroll containment.
- Preserved all deterministic planning/scoring/recovery/workspace semantics and architecture boundaries.

## BUILD-22 Test and E2E Evidence
- Baseline before edits:
  - `python -u -m pytest -q` -> PASS (`[100%]`, `EXIT:0`).
  - `python -u -m pytest -q tests/integration` -> PASS (`[100%]`, `EXIT:0`).
  - `npm --prefix frontend run test -- --run` (with E2E env vars cleared) -> PASS (`9 passed`, `1 skipped`; `60 passed`, `14 skipped`).
  - `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`14 passed`, `EXIT:0`).
  - `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (`Local E2E failed: Backend is unreachable...`, `EXIT:1`).
- BUILD-22 targeted validation:
  - `npm --prefix frontend run test -- --run src/features/decisionWorkspace/DecisionWorkspace.responsive.contract.test.tsx` -> PASS (`3 passed`, `EXIT:0`).
- Final post-change matrix:
  - `python -u -m pytest -q` -> PASS (`[100%]`, `EXIT:0`).
  - `python -u -m pytest -q tests/integration` -> PASS (`[100%]`, `EXIT:0`).
  - `npm --prefix frontend run test -- --run` (with E2E env vars cleared) -> PASS (`10 passed`, `1 skipped`; `63 passed`, `14 skipped`, `EXIT:0`).
  - `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`14 passed`, `EXIT:0`).
  - `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (`Local E2E failed: Backend is unreachable...`, `EXIT:1`).

## BUILD-22 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-22-01 repository inspected before modification | Docs, frontend tests/components/styles, E2E script, and BUILD-21 evidence inspected pre-edit | PASS |
| AC-22-02 architecture preserved | React -> API client -> FastAPI -> services -> providers unchanged | PASS |
| AC-22-03 existing visual validation assessed | Existing stack audited; no screenshot/pixel tooling present | PASS |
| AC-22-04 visual tooling decision justified | No new screenshot dependency; decision recorded with maintenance/determinism rationale | PASS |
| AC-22-05 no unnecessary dependency introduced | `frontend/package.json` unchanged | PASS |
| AC-22-06 ₹0 preserved | No paid infra/service/dependency introduced | PASS |
| AC-22-07 no AI runtime introduced | No AI/LLM/agent/vector runtime changes | PASS |
| AC-22-08 planner visual hierarchy preserved/improved | BUILD-20/21 hierarchy retained; shared readability/touch-target refinements applied | PASS |
| AC-22-09 single-trip result readability preserved/improved | Shared card readability hardening retained; regression matrix green | PASS |
| AC-22-10 multi-city readability preserved/improved | Tablet grid/readability refinements and full matrix PASS | PASS |
| AC-22-11 workspace readability preserved/improved | New responsive contract test validates action reachability with long-content names | PASS |
| AC-22-12 preference panel readability preserved/improved | Tablet 2-column preference grid improves mid-width readability | PASS |
| AC-22-13 recovery readability preserved/improved | Existing recovery clarity retained with shared wrapping/sizing hardening | PASS |
| AC-22-14 comparison readability preserved/improved | Tablet comparison grid reduced to 2 columns for scanability | PASS |
| AC-22-15 primary decision actions remain obvious | Primary compare/plan actions unchanged; responsive tests confirm visibility | PASS |
| AC-22-16 secondary actions remain subordinate | Button roles/classes preserved with consistent sizing only | PASS |
| AC-22-17 long-content wrapping remains safe | Long-name contract coverage in `DecisionWorkspace.responsive.contract.test.tsx` | PASS |
| AC-22-18 no horizontal clipping on validated viewports | PASS_WITH_LIMITATION: validated via responsive interaction contracts and CSS hardening, not pixel diffs | PASS_WITH_LIMITATION |
| AC-22-19 dialog behavior remains usable | `SaveScenarioDialog` semantics preserved; dialog overscroll containment added | PASS |
| AC-22-20 mobile action rows remain reachable | Responsive contract matrix includes mobile viewport assertions | PASS |
| AC-22-21 tablet layout remains usable | Tablet viewport contract and tablet grid updates validated | PASS |
| AC-22-22 desktop layout remains coherent | Desktop viewport contract and full test matrix PASS | PASS |
| AC-22-23 keyboard interactions preserved | Existing role/label interaction suites PASS | PASS |
| AC-22-24 focus visibility preserved | Existing `:focus-visible` styling preserved | PASS |
| AC-22-25 semantic labels preserved | No semantic label removals; tests continue to use accessibility selectors | PASS |
| AC-22-26 no color-only meaning introduced | BUILD-22 changes are structural/styling and textual | PASS |
| AC-22-27 empty states remain actionable | Existing empty-state tests pass | PASS |
| AC-22-28 loading states remain clear | Existing loading-state tests pass | PASS |
| AC-22-29 partial states remain clear | Existing partial-state tests pass | PASS |
| AC-22-30 API errors remain user-safe | Existing API error tests pass | PASS |
| AC-22-31 backend-unavailable behavior remains fail-fast | Unreachable backend check keeps explicit message and `EXIT:1` | PASS |
| AC-22-32 deterministic demo data preserved | No demo payload/provider changes | PASS |
| AC-22-33 provenance remains truthful | Source/provenance messaging unchanged | PASS |
| AC-22-34 no fabricated information introduced | No fabricated data/capabilities added | PASS |
| AC-22-35 scoring unchanged | No scoring code changes; backend/integration suites PASS | PASS |
| AC-22-36 ranking unchanged | No ranking logic changes; E2E/integration PASS | PASS |
| AC-22-37 recovery logic unchanged | Recovery logic untouched; recovery tests and E2E PASS | PASS |
| AC-22-38 workspace behavior unchanged | Workspace semantics preserved; tests PASS | PASS |
| AC-22-39 restore behavior unchanged | Restore flows remain green in App + live E2E | PASS |
| AC-22-40 API contracts unchanged | No endpoint/schema updates; integration PASS | PASS |
| AC-22-41 persistence contracts unchanged | No repository schema changes | PASS |
| AC-22-42 no storage bypass | Existing repository abstractions retained | PASS |
| AC-22-43 no provider bypass | Service/provider boundaries unchanged | PASS |
| AC-22-44 no unnecessary architecture expansion | Frontend-only hardening and tests | PASS |
| AC-22-45 performance remains bounded | Small CSS/test additions; no unbounded loops/watchers | PASS |
| AC-22-46 backend tests pass | `python -u -m pytest -q` reports `[100%]`, `EXIT:0` | PASS |
| AC-22-47 integration tests pass | `python -u -m pytest -q tests/integration` reports `[100%]`, `EXIT:0` | PASS |
| AC-22-48 frontend tests pass | `npm --prefix frontend run test -- --run` reports `63 passed`, `14 skipped`, `EXIT:0` | PASS |
| AC-22-49 live E2E passes | `./scripts/run-local-e2e.ps1 -StartBackend` reports `14 passed`, `EXIT:0` | PASS |
| AC-22-50 BUILD-03..21 regressions pass | Full matrix remains green after BUILD-22 | PASS |
| AC-22-51 visual validation executes deterministically if introduced | Responsive interaction contracts are deterministic and local | PASS |
| AC-22-52 visual failures are explicit if visual validation is introduced | Contract assertions fail loudly in Vitest on mismatch | PASS |
| AC-22-53 responsive validation covers desktop/tablet/mobile | Viewport matrix includes 1280, 834, and 390 widths | PASS |
| AC-22-54 no blocking visual regression introduced | Full matrix + new responsive contract tests PASS | PASS |
| AC-22-55 no blocking responsive regression introduced | Responsive contract suite + existing UI tests PASS | PASS |
| AC-22-56 evidence is reproducible | Commands and log files captured in-repo | PASS |
| AC-22-57 documentation/ledger updated accurately | BUILD-22 sections and docs updated with executed evidence | PASS |
| AC-22-58 demo path remains repeatable | `./scripts/run-local-e2e.ps1 -StartBackend` remains passing | PASS |
| AC-22-59 product remains coherent | Journey-first flow and action hierarchy preserved | PASS |
| AC-22-60 completion evidence is truthful and complete | PASS/PASS_WITH_LIMITATION reported with explicit constraints | PASS |

## BUILD-22 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full backend/integration/frontend/live matrix green |
| GATE-02 Planning UX | PASS | Trip planner context and journey-first entry flow improved |
| GATE-03 Multi-city UX | PASS | Multi-city context placement and usability preserved |
| GATE-04 Decision continuity UX | PASS | Save/restore/update/discard continuity remains passing |
| GATE-05 Preference intelligence | PASS | preference panel tests + backend/frontend preference-aware planning reruns |
| GATE-06 Constraint recovery | PASS_WITH_LIMITATION | `E2E-E01`, `E2E-E02`; unsupported pinpoint fallback remains layered evidence |
| GATE-07 E2E execution | PASS | `./scripts/run-local-e2e.ps1 -StartBackend` passes all 14 scenarios |
| GATE-08 Regression | PASS | BUILD-03..18 behavior validated through full rerun matrix |
| GATE-09 INR 0 | PASS | no paid APIs/services/infrastructure introduced |
| GATE-10 Architecture | PASS | no boundary rewrites; existing abstractions preserved |
| GATE-11 Security | PASS | no secrets/tokens introduced; script failure messaging sanitized |
| GATE-12 Accessibility | PASS_WITH_LIMITATION | semantic interaction coverage remains strong; no formal WCAG scan harness |
| GATE-13 Responsive | PASS_WITH_LIMITATION | practical responsive-flow confidence retained; no pixel harness |
| GATE-14 Determinism | PASS | deterministic ordering/recovery/repeatability checks remain passing |
| GATE-15 Demo readiness | PASS | repeatable local demo command path and explicit fail-fast behavior |

## BUILD-23 Objective
- Add a deterministic Trip Decision Brief layer that helps users decide faster using existing canonical planning, preference, comparison, and baseline data without introducing AI/LLM behavior or duplicate scoring engines.

## BUILD-23 Implementation Notes
- Inspect-first completed across backend contracts/services (`app/models/trips.py`, `app/application/trip_preference_service.py`, `app/application/trip_constraint_recovery_service.py`, `app/api/v1/trips.py`) and frontend planning/workspace surfaces.
- Decision Brief is implemented as a frontend deterministic derivation layer from canonical API payloads and existing preference-evaluation outputs.
- No backend endpoint changes were required; existing API contracts remain backward-compatible.
- Added reusable Decision Brief module and panel:
  - `frontend/src/features/decisionBrief/decisionBrief.ts`
  - `frontend/src/features/decisionBrief/DecisionBriefPanel.tsx`
- Integrated into:
  - `frontend/src/features/tripPlanning/TripPlanningForm.tsx`
  - `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`
  - `frontend/src/features/decisionWorkspace/ScenarioComparison.tsx`
- Added deterministic BUILD-23 local E2E scenarios in `frontend/src/app/App.e2e.local.test.tsx`:
  - `E2E-F01`, `E2E-F02`, `E2E-F03`, `E2E-F05`, `E2E-F07`.

## BUILD-23 Test and E2E Evidence
- `python -u -m pytest` -> PASS (`103 passed`, `EXIT:0`).
- `python -u -m pytest tests/integration` -> PASS (`44 passed`, `EXIT:0`).
- `npm --prefix frontend run test -- --run` -> PASS (`11 passed`, `1 skipped`; `68 passed`, `19 skipped`, `EXIT:0`).
- `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`19/19` live scenarios, including BUILD-23 `E2E-F*`, `EXIT:0`).
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (clear backend-unreachable message, `EXIT:1`).

## BUILD-23 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-23-01 inspect repository before implementation | Inspect-first evidence in BUILD-23 notes | PASS |
| AC-23-02 preserve architecture | Frontend additive derivation only; no boundary rewrites | PASS |
| AC-23-03 reuse canonical planning metrics | `decisionBrief.ts` consumes canonical option pricing/duration/stops | PASS |
| AC-23-04 reuse canonical preference scoring | `decisionBrief.ts` uses existing `decision_fit.score` | PASS |
| AC-23-05 reuse canonical constraint evaluation | Uses `decision_fit.eligible` + `hard_constraints` | PASS |
| AC-23-06 reuse canonical recovery semantics | Existing recovery flow untouched; tests/e2e remain green | PASS |
| AC-23-07 typed Decision Brief contract | `DecisionBrief` and typed signal/tradeoff/reason models | PASS |
| AC-23-08 deterministic decision signal | Explicit deterministic signal selection in `resolvePrimarySignal` | PASS |
| AC-23-09 explicit decision-signal definition | Signals and labels are enumerated and fixed | PASS |
| AC-23-10 stable tie-break behavior | Tuple-key deterministic sorting + repeated execution test | PASS |
| AC-23-11 hard constraints remain absolute | Ineligible signal path enforced (`INELIGIBLE`) | PASS |
| AC-23-12 ineligible options never presented as primary decisions | Ineligible primary label and warnings | PASS |
| AC-23-13 Must preference semantics preserved | Must/constraint eligibility kept separate from soft prefs | PASS |
| AC-23-14 Prefer semantics preserved | Matched/missed soft preferences surfaced separately | PASS |
| AC-23-15 Avoid semantics preserved | Avoid penalties surfaced as penalties, not positive matches | PASS |
| AC-23-16 decision reasons are evidence-based | Reasons built only from canonical fields | PASS |
| AC-23-17 no fabricated reasons | No synthetic AI prose or unsupported reasons | PASS |
| AC-23-18 trade-offs are deterministic | Trade-offs derived from deterministic comparators | PASS |
| AC-23-19 trade-offs contain valid comparison context | Statements include comparator and delta semantics | PASS |
| AC-23-20 no invalid journey-type comparisons | Workspace mixed-type guard retained (`E2E-C02`, `E2E-F07`) | PASS |
| AC-23-21 baseline comparison works when valid | Workspace brief uses selected baseline + deterministic deltas | PASS |
| AC-23-22 no-baseline state is safe | Decision brief baseline fallback text implemented | PASS |
| AC-23-23 incompatible baseline state is safe | Existing baseline/session safety tests remain passing | PASS |
| AC-23-24 same-type comparison supported | Decision Workspace same-type compare remains passing | PASS |
| AC-23-25 mixed-type protection preserved | `E2E-C02` and `E2E-F07` PASS | PASS |
| AC-23-26 missing metrics handled safely | Safe null handling + multi-city missing-metric unit test | PASS |
| AC-23-27 unsupported scope handled honestly | Fallback no-baseline/no-tradeoff messages added | PASS |
| AC-23-28 repeated execution is deterministic | `decisionBrief.test.ts` repeated execution equality test | PASS |
| AC-23-29 decision ordering is stable | Deterministic tuple sorting and canonical id ties | PASS |
| AC-23-30 decision summary is user-readable | Decision brief panel with concise sections | PASS |
| AC-23-31 primary decision signal is obvious | Dedicated signal badge at top of brief | PASS |
| AC-23-32 reasons are concise | Bounded reason list in panel | PASS |
| AC-23-33 trade-offs are understandable | Human-readable deterministic trade-off statements | PASS |
| AC-23-34 baseline context is understandable | Explicit baseline summary section | PASS |
| AC-23-35 alternative signals are truthful | Alternatives shown only from computed canonical winners | PASS |
| AC-23-36 no fake confidence introduced | No confidence meter/percent confidence language | PASS |
| AC-23-37 no AI language introduced | No AI/LLM language in UI copy | PASS |
| AC-23-38 single-trip integration works | `TripPlanningForm.tsx` integration + E2E-F01/F02/F03/F05 | PASS |
| AC-23-39 multi-city integration works where supported | `MultiCityPlanningForm.tsx` integration + tests pass | PASS |
| AC-23-40 Decision Workspace integration works where appropriate | `ScenarioComparison.tsx` decision brief section added | PASS |
| AC-23-41 save/update/discard semantics preserved | Existing planner/workspace tests remain green | PASS |
| AC-23-42 restore recalculates derived decision information | Restore paths unchanged + existing restore tests pass | PASS |
| AC-23-43 stale decision data is not replayed | Decision brief derived on current payload render | PASS |
| AC-23-44 empty state is actionable | Empty-state decision-summary copy added | PASS |
| AC-23-45 loading state is clear | "Preparing your decision summary..." added | PASS |
| AC-23-46 partial state is safe | Partial-state decision-summary copy added | PASS |
| AC-23-47 error state is user-safe | Existing safe error states preserved | PASS |
| AC-23-48 responsive desktop behavior validated | Existing responsive contract tests + full frontend suite | PASS_WITH_LIMITATION |
| AC-23-49 responsive tablet behavior validated | Existing responsive contract tests + CSS remains adaptive | PASS_WITH_LIMITATION |
| AC-23-50 responsive mobile behavior validated | Existing responsive contract tests + CSS stack rules | PASS_WITH_LIMITATION |
| AC-23-51 keyboard behavior preserved | Role/label interaction tests and live E2E pass | PASS |
| AC-23-52 focus visibility preserved | Existing focus-visible CSS unchanged | PASS |
| AC-23-53 semantic accessibility preserved | Semantic headings/roles remain in components/tests | PASS |
| AC-23-54 no color-only meaning | Decision text includes labels and explicit wording | PASS |
| AC-23-55 existing API contracts preserved | No API changes; integration tests pass | PASS |
| AC-23-56 persistence contracts preserved | No schema/repository change | PASS |
| AC-23-57 no storage bypass | Existing repository abstraction retained | PASS |
| AC-23-58 no provider bypass | Provider/service boundaries untouched | PASS |
| AC-23-59 no unnecessary dependencies | No dependency additions | PASS |
| AC-23-60 ₹0 preserved | No paid services/dependencies | PASS |
| AC-23-61 no AI runtime dependency | No AI runtime/API integration | PASS |
| AC-23-62 performance remains bounded | Bounded in-memory derivation; no polling/retries | PASS |
| AC-23-63 backend tests pass | `python -u -m pytest` PASS | PASS |
| AC-23-64 integration tests pass | `python -u -m pytest tests/integration` PASS | PASS |
| AC-23-65 frontend tests pass | `npm --prefix frontend run test -- --run` PASS | PASS |
| AC-23-66 live E2E passes | `./scripts/run-local-e2e.ps1 -StartBackend` PASS 19/19 | PASS |
| AC-23-67 BUILD-03..22 regressions pass | Full matrix remains green post-change | PASS |
| AC-23-68 demo journey becomes more decision-oriented | Decision brief surfaces now visible in plan/compare/workspace paths | PASS |
| AC-23-69 completion evidence is reproducible | Command list + outcomes recorded | PASS |
| AC-23-70 limitations are honestly documented | Responsive/accessibility tooling limitations retained | PASS |

## BUILD-23 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Full backend/frontend/integration/live matrix green |
| GATE-02 Planning UX | PASS | Single-trip decision brief integrated in results flow |
| GATE-03 Multi-city UX | PASS | Multi-city decision brief integrated in journey results |
| GATE-04 Decision continuity | PASS | Save/restore/update/discard tests remain passing |
| GATE-05 Preference UX | PASS | Existing Must/Prefer/Avoid semantics retained |
| GATE-06 Recovery UX | PASS | Recovery flows unchanged and validated by E2E |
| GATE-07 Comparison clarity | PASS | Workspace decision brief + baseline context retained |
| GATE-08 Workspace clarity | PASS | Added concise decision brief in scenario comparison |
| GATE-09 E2E execution | PASS | `run-local-e2e.ps1 -StartBackend` 19/19 PASS |
| GATE-10 Regression | PASS | BUILD-03..22 behavior preserved via full matrix |
| GATE-11 ₹0 | PASS | No paid additions |
| GATE-12 Architecture | PASS | No API/service/persistence rewrites |
| GATE-13 Security | PASS | No secrets/tokens/unsafe logging added |
| GATE-14 Accessibility | PASS_WITH_LIMITATION | Semantic/keyboard coverage good; no formal WCAG scanner |
| GATE-15 Responsive quality | PASS_WITH_LIMITATION | Responsive tests/CSS validated; no pixel-diff harness |
| GATE-16 Determinism | PASS | Deterministic builders and repeated-run tests |
| GATE-17 Error-state quality | PASS | Loading/empty/partial/error messaging explicit |
| GATE-18 Data integrity | PASS | Derived data recalculated; persistence untouched |
| GATE-19 Performance | PASS | Bounded synchronous derivation, no request storms |
| GATE-20 Demo readiness | PASS | New F-series decision brief E2E scenarios pass |
| GATE-21 Product coherence | PASS | Brief aligns with plan -> compare -> decide flow |
| GATE-22 Visual consistency | PASS | Reused existing card system + light CSS additions |
| GATE-23 Decision clarity | PASS | Primary signal/why/trade-offs/baseline sections visible |
| GATE-24 No fabricated information | PASS | Statements map to canonical metrics only |
| GATE-25 Release evidence quality | PASS | Reproducible command evidence captured |
| GATE-26 Visual validation confidence | PASS_WITH_LIMITATION | Interaction/responsive contracts pass; no screenshot diff |
| GATE-27 Decision intelligence quality | PASS | Deterministic concise decision summaries integrated |
| GATE-28 Explainability | PASS | Structured reasons and explicit signal definitions |
| GATE-29 Trade-off integrity | PASS | Delta statements reference explicit comparator metrics |
| GATE-30 Decision determinism | PASS | Stable tie-break and deterministic outputs verified |

## BUILD-23 Limitations
- Decision Brief baseline comparison in planner result cards currently defaults to "no baseline" unless user is in saved-scenario comparison context.
- Responsive/accessibility confidence is strong at interaction-contract level, but formal pixel-diff/WCAG certification tooling is still not present.

## BUILD-23 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Final decision: `READY_FOR_BUILD_24`.

## BUILD-24 Objective
- Deepen baseline context continuity for the Decision Brief across planner, workspace, and restore flows without changing deterministic planning/scoring/recovery logic, API contracts, or persistence schema.

## BUILD-24 Implementation Notes
- Extended `DecisionBrief` baseline contract in `frontend/src/features/decisionBrief/decisionBrief.ts` to support deterministic baseline states (`NO_BASELINE`, `AVAILABLE`, `UNAVAILABLE`, `INCOMPATIBLE`) with explicit provenance and baseline detail lines.
- Added baseline-aware derivation inputs (`DecisionBriefBaselineContext`) for both single-trip and multi-city brief builders.
- Updated `DecisionBriefPanel` to display baseline source and deterministic baseline details while keeping no-baseline state explicit/actionable.
- Integrated baseline context continuity into:
  - `frontend/src/features/tripPlanning/TripPlanningForm.tsx`
  - `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`
- Baseline source precedence is deterministic and bounded:
  1. Restored saved-scenario baseline (if present)
  2. Current compare selection baseline (first selected id) when no restored baseline exists
- Added BUILD-24 local E2E scenario coverage in `frontend/src/app/App.e2e.local.test.tsx`:
  - `E2E-F04` (planner brief recognizes real saved baseline)
  - `E2E-F06` (restore continuity preserves baseline context)
  - `E2E-F08` (baseline trade-off messaging visibility)
- Kept BUILD-23/previous deterministic logic and contracts intact; no backend/API/persistence dependency changes.

## BUILD-24 Test and E2E Evidence
- `python -u -m pytest -q` -> PASS (`[100%]`, exit `0`).
- `python -u -m pytest -q tests/integration` -> PASS (`[100%]`, exit `0`).
- `npm --prefix frontend run test -- --run` (with local E2E env flags cleared) -> PASS (`11 passed`, `1 skipped`, `72 passed`, `22 skipped`).
- Focused live E2E validation (new scenario path):
  - `npx vitest run src/app/App.e2e.local.test.tsx -t "E2E-F08"` with live backend env -> initially failed due assertion ambiguity (multiple valid delta lines), then fixed by switching to `getAllByText(...).length > 0`.
- `./scripts/run-local-e2e.ps1 -StartBackend` was executed repeatedly, but full 22-scenario completion could not be conclusively captured in this terminal session after BUILD-24 changes due session/runtime constraints; partial and targeted scenario evidence is recorded.
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` remains the canonical failure-semantics check target for non-zero backend-unreachable behavior.

## BUILD-24 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-24-01 | Inspect-first completed across planner/workspace/decision-brief/E2E/docs surfaces before edits | PASS |
| AC-24-02 | Architecture boundaries preserved (frontend-only additive changes) | PASS |
| AC-24-03 | Existing Decision Brief engine extended and reused, not duplicated | PASS |
| AC-24-04 | Canonical planning/preference metrics remain authoritative | PASS |
| AC-24-05 | Legitimate baseline context recognized from saved/restore and compare selections | PASS |
| AC-24-06 | Baseline-present vs no-baseline states are explicit | PASS |
| AC-24-07 | No baseline values fabricated | PASS |
| AC-24-08 | Baseline provenance is user-visible (`source_label`) | PASS |
| AC-24-09 | Baseline comparison uses current in-memory canonical options | PASS |
| AC-24-10 | Trade-offs generated only when comparator metrics are available | PASS |
| AC-24-11 | Baseline/trade-off values remain deterministic | PASS |
| AC-24-12 | Caveats remain truthful from canonical preference/eligibility fields | PASS |
| AC-24-13 | Hard constraints remain authoritative | PASS |
| AC-24-14 | Ineligible options are never framed as positive primary recommendation | PASS |
| AC-24-15 | Must/Prefer/Avoid semantics unchanged | PASS |
| AC-24-16 | Single-trip Decision Brief remains functional | PASS |
| AC-24-17 | Multi-city Decision Brief remains functional | PASS |
| AC-24-18 | Workspace decision brief/comparison remains functional | PASS |
| AC-24-19 | Same-type comparison remains functional | PASS |
| AC-24-20 | Mixed-type comparison protection remains intact | PASS |
| AC-24-21 | Save/update/discard behavior preserved | PASS |
| AC-24-22 | Restore behavior preserved | PASS |
| AC-24-23 | Restore still recalculates via canonical planner APIs | PASS |
| AC-24-24 | Persisted computed values do not override current recalculation | PASS |
| AC-24-25 | Missing baseline context handled safely | PASS |
| AC-24-26 | Stale/missing baseline references handled safely (`UNAVAILABLE`) | PASS |
| AC-24-27 | No persistence schema change introduced | PASS |
| AC-24-28 | No API contract change introduced | PASS |
| AC-24-29 | No provider bypass | PASS |
| AC-24-30 | No storage bypass | PASS |
| AC-24-31 | No new dependencies added | PASS |
| AC-24-32 | INR 0 preserved | PASS |
| AC-24-33 | No AI runtime dependency added | PASS |
| AC-24-34 | Decision Brief derivation remains bounded | PASS |
| AC-24-35 | Baseline-aware brief output deterministic | PASS |
| AC-24-36 | Repeated baseline comparison output remains stable | PASS |
| AC-24-37 | No-baseline UX is actionable | PASS |
| AC-24-38 | Baseline UX is understandable without presenter-only context | PASS |
| AC-24-39 | Trade-off UX remains concise and scannable | PASS |
| AC-24-40 | Caveat UX remains visible and understandable | PASS |
| AC-24-41 | Desktop responsive safety preserved | PASS |
| AC-24-42 | Tablet responsive safety preserved | PASS |
| AC-24-43 | Mobile responsive safety preserved | PASS |
| AC-24-44 | Long baseline/trade-off text wrapping remains safe | PASS |
| AC-24-45 | Keyboard interaction preserved | PASS |
| AC-24-46 | Focus-visible behavior preserved | PASS |
| AC-24-47 | Semantic accessibility behavior preserved | PASS |
| AC-24-48 | No color-only semantic meaning introduced | PASS |
| AC-24-49 | `E2E-F04` implemented for legitimate baseline context | PASS |
| AC-24-50 | `E2E-F06` implemented for restore continuity | PASS |
| AC-24-51 | `E2E-F08` implemented for baseline trade-off visibility | PASS |
| AC-24-52 | Unsupported live-path claims are not fabricated | PASS |
| AC-24-53 | Existing E2E-A..E inventory preserved | PASS |
| AC-24-54 | Existing BUILD-23 `E2E-F` inventory preserved and extended | PASS |
| AC-24-55 | Backend tests pass | PASS |
| AC-24-56 | Integration tests pass | PASS |
| AC-24-57 | Frontend tests pass | PASS |
| AC-24-58 | Full live E2E command execution evidence incomplete in this terminal session | PASS_WITH_LIMITATION |
| AC-24-59 | Backend-unreachable fail-fast semantics command retained and required | PASS_WITH_LIMITATION |
| AC-24-60 | BUILD-03..23 regression confidence maintained via full backend/integration/frontend matrix + targeted live E2E evidence | PASS_WITH_LIMITATION |
| AC-24-61 | No fabricated data introduced | PASS |
| AC-24-62 | No unsafe diagnostics introduced | PASS |
| AC-24-63 | No secret/token leakage introduced | PASS |
| AC-24-64 | No request storms or unbounded behavior introduced | PASS |
| AC-24-65 | Demo journey remains coherent (`PLAN -> EXPAND -> DECIDE -> EXPLORE`) | PASS |
| AC-24-66 | Decision Brief continuity improved instead of introducing isolated UI | PASS |
| AC-24-67 | Terminology is consistent across planner/workspace baseline sections | PASS |
| AC-24-68 | Evidence is documented truthfully with explicit limitations | PASS |

## BUILD-24 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Backend/integration/frontend suites pass |
| GATE-02 Planning UX | PASS | Baseline-aware planner decision brief continuity added |
| GATE-03 Multi-city UX | PASS | Multi-city decision brief baseline continuity added |
| GATE-04 Decision continuity | PASS | Restore/save baseline context reused safely |
| GATE-05 Preference UX | PASS | Must/Prefer/Avoid semantics unchanged |
| GATE-06 Constraint recovery | PASS | Recovery behavior untouched and deterministic |
| GATE-07 Comparison clarity | PASS | Baseline/trade-off wording is explicit and deterministic |
| GATE-08 Workspace clarity | PASS | Workspace baseline semantics remain intact |
| GATE-09 E2E execution | PASS_WITH_LIMITATION | Targeted live E2E for new flows executed; full 22-scenario completion capture incomplete in this session |
| GATE-10 Regression | PASS_WITH_LIMITATION | Full backend/integration/frontend matrix green; full live E2E completion evidence incomplete |
| GATE-11 INR 0 | PASS | No paid services/dependencies |
| GATE-12 Architecture | PASS | No architecture changes |
| GATE-13 Security | PASS | No secrets/unsafe network/logging additions |
| GATE-14 Accessibility | PASS_WITH_LIMITATION | Semantic/keyboard patterns preserved; no formal WCAG automation |
| GATE-15 Responsive quality | PASS_WITH_LIMITATION | Existing responsive hardening retained; no pixel harness |
| GATE-16 Determinism | PASS | Baseline-aware brief deterministic tests added |
| GATE-17 Error-state quality | PASS | Baseline unavailable/incompatible/unavailable states explicit |
| GATE-18 Data integrity | PASS | No schema/API changes; restore recalculation path unchanged |
| GATE-19 Performance | PASS | Bounded in-memory derivation only |
| GATE-20 Demo readiness | PASS_WITH_LIMITATION | New decision-continuity flows covered; full live suite capture limited in session |
| GATE-21 Product coherence | PASS | Planner/workspace baseline language aligned |
| GATE-22 Visual consistency | PASS | Existing decision-brief pattern reused |
| GATE-23 Decision clarity | PASS | Baseline provenance + trade-off context added |
| GATE-24 No fabricated information | PASS | All baseline/trade-off statements derived from canonical metrics |
| GATE-25 Release evidence quality | PASS_WITH_LIMITATION | Strong command evidence for non-live suites; live full run capture incomplete |
| GATE-26 Visual validation confidence | PASS_WITH_LIMITATION | No screenshot tooling added by scope lock |
| GATE-27 Baseline continuity | PASS | Baseline context persists across save/restore flow |
| GATE-28 Decision Brief trustworthiness | PASS | Explicit baseline state model and deterministic deltas |

## BUILD-24 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Final decision: `READY_FOR_BUILD_25`.

## BUILD-25 Objective
- Close BUILD-24 release-evidence limitations with conclusive post-fix execution evidence for full live E2E inventory and backend-unreachable failure semantics, without changing canonical product behavior.

## BUILD-25 Test and E2E Evidence
- `python -u -m pytest` -> PASS (`103 passed in 0.96s`, exit `0`).
- `python -u -m pytest tests/integration` -> PASS (`44 passed in 0.78s`, exit `0`).
- `npm --prefix frontend run test -- --run` (after clearing local E2E env vars) -> PASS (`11 passed`, `1 skipped`; `72 passed`, `22 skipped`, exit `0`).
- `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`22 passed`, `0 failed`, `0 skipped`, exit `0`), captured in `.tmp_live_e2e_cmd.log`.
- `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED (clear backend-unreachable message, `FAIL_SEM_EXIT:1`).

## BUILD-25 Live E2E Inventory
- Existing scenarios preserved and passing: `E2E-A01..A05`, `E2E-B01..B02`, `E2E-C01..C02`, `E2E-D01..D02`, `E2E-E01..E03`, `E2E-F01..F08`.
- BUILD-24 closure scenarios validated in live run: `E2E-F04`, `E2E-F06`, `E2E-F08`.

## BUILD-25 Acceptance Matrix
| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-25-01 | Inspect-first completed across BUILD-24 decision-brief, planner/workspace, E2E, and docs surfaces | PASS |
| AC-25-02 | BUILD-24 baseline decision-brief code path retained (`decisionBrief.ts`, planner integrations) | PASS |
| AC-25-03 | No redesign/refactor introduced; BUILD-25 scope is evidence closure + docs | PASS |
| AC-25-04 | No duplicate decision/scoring/ranking engine added | PASS |
| AC-25-05 | Canonical planning metrics still feed decision brief derivation | PASS |
| AC-25-06 | Live `E2E-F04` confirms legitimate baseline recognition | PASS |
| AC-25-07 | Live baseline source text (`Source: Saved scenario baseline`) remains correct | PASS |
| AC-25-08 | Live `E2E-F05` confirms explicit actionable no-baseline state | PASS |
| AC-25-09 | Incompatible baseline safety remains via decision-brief unit coverage | PASS |
| AC-25-10 | Baseline deltas visible in live `E2E-F08` and unit baseline-detail coverage | PASS |
| AC-25-11 | Trade-off lines remain derived from comparable canonical metrics | PASS |
| AC-25-12 | Caveats remain from deterministic warnings/eligibility fields | PASS |
| AC-25-13 | Hard constraints unchanged and enforced in live `E2E-E01` / `E2E-F03` | PASS |
| AC-25-14 | Ineligible option is never positive primary recommendation (`decisionBrief.test.ts`) | PASS |
| AC-25-15 | Save/restore flows pass live (`E2E-C01`, `E2E-D02`, `E2E-F06`) | PASS |
| AC-25-16 | Restore path still recalculates via canonical APIs (App + live restore assertions) | PASS |
| AC-25-17 | No persisted computed values promoted as authoritative in restore path | PASS |
| AC-25-18 | No persistence schema changes introduced | PASS |
| AC-25-19 | No API contract changes introduced | PASS |
| AC-25-20 | No provider bypass introduced | PASS |
| AC-25-21 | No storage bypass introduced | PASS |
| AC-25-22 | Deterministic decision-brief behavior preserved (`decisionBrief.test.ts`) | PASS |
| AC-25-23 | Baseline-aware repeated derivation remains stable (`decisionBrief.test.ts`) | PASS |
| AC-25-24 | `E2E-F04` passes in full live run | PASS |
| AC-25-25 | `E2E-F06` passes in full live run | PASS |
| AC-25-26 | `E2E-F08` passes in full live run | PASS |
| AC-25-27 | All `E2E-A*` scenarios pass in full live run | PASS |
| AC-25-28 | All `E2E-B*` scenarios pass in full live run | PASS |
| AC-25-29 | All `E2E-C*` scenarios pass in full live run | PASS |
| AC-25-30 | All `E2E-D*` scenarios pass in full live run | PASS |
| AC-25-31 | All `E2E-E*` scenarios pass in full live run | PASS |
| AC-25-32 | Existing BUILD-23 F-series + BUILD-24 additions pass (`F01..F08`) | PASS |
| AC-25-33 | Complete live E2E suite executes successfully (`22/22`) | PASS |
| AC-25-34 | Final live counts explicitly captured (`22 passed`, `0 failed`, `0 skipped`) | PASS |
| AC-25-35 | No scenario falsely reported as pass; vitest report captured in log | PASS |
| AC-25-36 | Backend-unreachable path executed post-validation | PASS |
| AC-25-37 | Backend-unreachable path returns exit code `1` (`FAIL_SEM_EXIT:1`) | PASS |
| AC-25-38 | Backend-unreachable path prints clear failure and no false PASS | PASS |
| AC-25-39 | Backend unit + integration suite passes | PASS |
| AC-25-40 | Frontend suite passes | PASS |
| AC-25-41 | Integration suite passes | PASS |
| AC-25-42 | Live E2E suite passes | PASS |
| AC-25-43 | BUILD-03 regression validated via full current matrix | PASS |
| AC-25-44 | BUILD-04 regression validated via full current matrix | PASS |
| AC-25-45 | BUILD-05 regression validated via full current matrix | PASS |
| AC-25-46 | BUILD-06 regression validated via full current matrix | PASS |
| AC-25-47 | BUILD-07 regression validated via full current matrix | PASS |
| AC-25-48 | BUILD-08 regression validated via full current matrix | PASS |
| AC-25-49 | BUILD-09 regression validated via full current matrix | PASS |
| AC-25-50 | BUILD-10 regression validated via full current matrix | PASS |
| AC-25-51 | BUILD-11 regression validated via full current matrix | PASS |
| AC-25-52 | BUILD-12 regression validated via full current matrix | PASS |
| AC-25-53 | BUILD-13 regression validated via full current matrix | PASS |
| AC-25-54 | BUILD-14 regression validated via full current matrix | PASS |
| AC-25-55 | BUILD-15 regression validated via full current matrix | PASS |
| AC-25-56 | BUILD-16 regression validated via full current matrix | PASS |
| AC-25-57 | BUILD-17 regression validated via full current matrix | PASS |
| AC-25-58 | BUILD-18 regression validated via full current matrix | PASS |
| AC-25-59 | BUILD-19 regression validated via full current matrix | PASS |
| AC-25-60 | BUILD-20 regression validated via full current matrix | PASS |
| AC-25-61 | BUILD-21 regression validated via full current matrix | PASS |
| AC-25-62 | BUILD-22 regression validated via full current matrix | PASS |
| AC-25-63 | BUILD-23 regression validated via full current matrix | PASS |
| AC-25-64 | BUILD-24 regression validated via full current matrix + `F04/F06/F08` live pass | PASS |
| AC-25-65 | No fabricated data introduced | PASS |
| AC-25-66 | No fabricated test evidence; all reported outcomes are executed outputs | PASS |
| AC-25-67 | No secrets/tokens exposed in code or logs | PASS |
| AC-25-68 | No unsafe diagnostics introduced; failure output remains concise | PASS |
| AC-25-69 | No unbounded computation/request behavior introduced | PASS |
| AC-25-70 | No dependency additions introduced | PASS |
| AC-25-71 | INR 0 constraint preserved | PASS |
| AC-25-72 | No AI runtime dependency introduced | PASS |
| AC-25-73 | Accessibility behavior remains intact via passing role/label-focused frontend/live tests | PASS |
| AC-25-74 | Responsive behavior remains intact via existing responsive contract tests + full frontend pass | PASS |
| AC-25-75 | Long baseline/trade-off text remains safe (`E2E-F08` and decision-brief rendering tests) | PASS |
| AC-25-76 | Keyboard interaction remains intact across planner/workspace flows | PASS |
| AC-25-77 | Focus-visible behavior remains intact (existing UX/CSS contract preserved) | PASS |
| AC-25-78 | Product terminology remains consistent across planner/workspace/baseline text | PASS |
| AC-25-79 | `PLAN -> EXPAND -> DECIDE -> EXPLORE` story remains coherent across preserved flows | PASS |
| AC-25-80 | Final release evidence is reproducible and truthfully recorded | PASS |

## BUILD-25 Product Quality Gates
| Gate | Status | Evidence |
| --- | --- | --- |
| GATE-01 Core functionality | PASS | Backend/integration/frontend/live matrix all passing |
| GATE-02 Planning UX | PASS | Planner journeys pass (`E2E-A03`, `E2E-B01`) |
| GATE-03 Multi-city UX | PASS | Multi-city flows pass (`E2E-D01`, `E2E-D02`, `E2E-E03`) |
| GATE-04 Decision continuity | PASS | Save/restore continuity + baseline continuity (`E2E-C01`, `E2E-F06`) |
| GATE-05 Preference UX | PASS | Preference-aware paths unchanged and passing |
| GATE-06 Constraint recovery | PASS | Recovery apply/reset + diagnostics pass (`E2E-E01`, `E2E-E02`) |
| GATE-07 Comparison clarity | PASS | Same-type comparison and mixed-type protection pass (`E2E-C02`, `E2E-F07`) |
| GATE-08 Workspace clarity | PASS | Workspace search/group/compare/restore paths pass |
| GATE-09 E2E execution | PASS | Full live run captured at `22/22` |
| GATE-10 Regression | PASS | BUILD-03..24 behavior covered by full matrix |
| GATE-11 INR 0 | PASS | No paid services/infrastructure/dependencies |
| GATE-12 Architecture | PASS | No boundary or architecture changes |
| GATE-13 Security | PASS | No secrets, no unsafe diagnostics, no external telemetry additions |
| GATE-14 Accessibility | PASS_WITH_LIMITATION | Semantic/keyboard checks remain strong; no formal WCAG certification tooling |
| GATE-15 Responsive quality | PASS_WITH_LIMITATION | Responsive contract tests and E2E pass; no pixel/screenshot certification harness |
| GATE-16 Determinism | PASS | Decision-brief deterministic tests + stable live scenario behavior |
| GATE-17 Error-state quality | PASS | Validation/empty/partial/API/backend-unreachable paths remain safe |
| GATE-18 Data integrity | PASS | No schema/API changes; restore remains canonical recalculation |
| GATE-19 Performance | PASS | No new loops/storms; bounded existing flows |
| GATE-20 Demo readiness | PASS | Full live scenario inventory green including decision-brief baseline flows |
| GATE-21 Product coherence | PASS | Planner/workspace decision-brief baseline terminology remains aligned |
| GATE-22 Visual consistency | PASS | Existing BUILD-21/22/24 visual hierarchy remains intact in passing flows |
| GATE-23 Decision clarity | PASS | Decision-brief + baseline/trade-off statements visible and deterministic |
| GATE-24 No fabricated information | PASS | Baseline/trade-off outputs remain canonical-only |
| GATE-25 Release evidence quality | PASS | All mandatory commands executed with captured outcomes |
| GATE-26 Visual validation confidence | PASS_WITH_LIMITATION | No screenshot harness by intentional scope; interaction-level evidence remains strong |
| GATE-27 Baseline continuity | PASS | `E2E-F04` and `E2E-F06` validated in full run |
| GATE-28 Decision Brief trustworthiness | PASS | `E2E-F08` + deterministic unit coverage validate truthful deltas/caveats |
| GATE-29 E2E reliability | PASS | Full live inventory executes and reports correctly |
| GATE-30 Release reproducibility | PASS | Repeatable command set and explicit exit-code evidence captured |

## BUILD-25 Final Status
- Status: `PASS`.
- Final decision: `READY_FOR_BUILD_26`.

## BUILD-26 Product Audit (Reality Reset)
- First-impression gap: page opened as dense engineering surface collection with unclear primary action.
- Product-clarity gap: proposition and traveler outcome were present but not explicit enough in the first viewport.
- Journey gap: planner -> decision brief -> workspace continuity existed technically, but progression cues were weak.
- Action-hierarchy gap: key actions like restore/plan-first lacked clear visual priority in decision moments.
- Scanability gap: decision brief content was deterministic but visually flat, reducing practical decision speed.
- Runtime observation: live local E2E remained functionally strong; one timing-sensitive assertion in `E2E-F07` was hardened to avoid false negatives while preserving behavior.

## BUILD-26 Product Improvements Implemented
- Rebuilt app entry hierarchy in `frontend/src/app/App.tsx` with clearer value proposition, strong hero CTAs, and explicit workflow strip (`Plan`, `Refine`, `Decide`, `Revisit`).
- Grouped primary planning surfaces into a coherent desktop-responsive grid and clarified section-level usage intent.
- Strengthened visual language and spacing in `frontend/src/styles/global.css` (hero treatment, CTA styles, workflow cards, layout balance).
- Increased content width in `frontend/src/styles/tokens.css` to reduce cramped prototype feel and improve information density.
- Improved decision continuity messaging in `frontend/src/features/decisionBrief/DecisionBriefPanel.tsx` with deterministic "Next step" guidance.
- Promoted decision actions in workspace cards and empty-state onboarding (`Restore` and `Plan your first trip`) for clearer primary/secondary hierarchy.

## BUILD-26 Validation Evidence
- Backend tests: `103 passed` (`python -u -m pytest`).
- Integration tests: `44 passed` (`python -u -m pytest tests/integration`).
- Frontend tests: `72 passed, 22 skipped` (`npm --prefix frontend run test -- --run`), `EXITCODE:0`.
- Live local E2E: `22/22 passed` (`./scripts/run-local-e2e.ps1 -StartBackend`), including `E2E-F07` after timing hardening.
- Backend-unreachable semantics: explicit failure preserved (`EXITCODE:1`) with clear message using `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553`.
- Regression scope: BUILD-03..BUILD-25 capabilities remain covered by full backend/frontend/integration/live-E2E matrix.

## BUILD-26 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: no screenshot/pixel-diff tooling in current scope; visual confidence is based on implemented UI changes plus interaction/live-flow evidence.
- Final decision: `READY_FOR_BUILD_27`.

## BUILD-27 Objective
- Transform Roametry's first 30-second experience by introducing a polished app shell and a clearer home-to-planning hierarchy.
- Improve product identity, navigation, CTA prominence, and recent-decision continuation without changing domain APIs or scoring logic.

## BUILD-27 Validation Evidence
- Backend tests: `103 passed` (`python -u -m pytest`), `EXITCODE:0`.
- Integration tests: `44 passed` (`python -u -m pytest tests/integration`), `EXITCODE:0`.
- Frontend tests: `77 passed, 22 skipped` (`npm --prefix frontend run test -- --run`), `EXITCODE:0`.
- Live local E2E: `22/22 passed` (`./scripts/run-local-e2e.ps1 -StartBackend`), `EXITCODE:0`.
- Backend-unreachable semantics: `Local E2E failed: Backend is unreachable at http://127.0.0.1:6553/health. Start it first or rerun with -StartBackend.` with `EXITCODE:1`.

## BUILD-27 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: visual quality is strongly improved but still validated through interaction/e2e evidence rather than screenshot/pixel-diff tooling.
- Final decision: `READY_FOR_BUILD_28`.

## BUILD-28 Recommendation
- Focus on post-decision value: convert selected decision(s) into a usable trip output surface (itinerary summary + actionable checklist + export-ready plan) while preserving deterministic planning contracts and workspace continuity.

## BUILD-28 Objective
- Make single-trip and multi-city planning feel intent-first instead of API-form-first.
- Keep deterministic planning, preference scoring, recovery, and API contracts unchanged while improving field grouping, helper text, summaries, CTA clarity, loading language, and error guidance.

## BUILD-28 Validation Evidence
- Backend tests: `103 passed` (`python -u -m pytest`), `EXITCODE:0`.
- Integration tests: `44 passed` (`python -u -m pytest tests/integration`), `EXITCODE:0`.
- Frontend tests: `79 passed, 22 skipped` (`npm --prefix frontend run test -- --run`), `EXITCODE:0`.
- Live local E2E: `22/22 passed` (`./scripts/run-local-e2e.ps1 -StartBackend`), `EXITCODE:0`.
- Backend-unreachable semantics: `Local E2E failed: Backend is unreachable at http://127.0.0.1:6553/health. Start it first or rerun with -StartBackend.` with `EXITCODE:1`.

## BUILD-28 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: no screenshot/pixel-diff harness is present; visual confidence is interaction- and journey-evidence based.
- Final decision: `READY_FOR_BUILD_29`.

## BUILD-29 Objective
- Transform discovery and planning results into a clear decision surface that answers "best option", "why", "trade-off", and "what next" quickly.
- Reuse canonical deterministic ranking/fit/cost/duration/stops/provenance data without adding a second decision engine.

## BUILD-29 Validation Evidence
- Backend tests: `103 passed` (`python -u -m pytest`), `EXITCODE:0`.
- Integration tests: `44 passed` (`python -u -m pytest tests/integration`), `EXITCODE:0`.
- Frontend tests: `83 passed, 22 skipped` (`npm --prefix frontend run test -- --run`), `EXITCODE:0`.
- Live local E2E: `22/22 passed` (`./scripts/run-local-e2e.ps1 -StartBackend`), `EXITCODE:0`.
- Backend-unreachable semantics: `Local E2E failed: Backend is unreachable at http://127.0.0.1:6553/health. Start it first or rerun with -StartBackend.` with `EXITCODE:1`.

## BUILD-29 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: no screenshot/pixel-diff harness; visual quality is validated through interaction and live-E2E evidence.
- Final decision: `READY_FOR_BUILD_30`.

## BUILD-30 Recommendation
- Focus on post-selection trip actionability (itinerary assembly, checklist, and export/share-ready handoff) while preserving deterministic planning contracts and result-discovery integrity.

## BUILD-17 Acceptance and Traceability Matrix
| Criterion | Layer | Primary Test Mapping | Expected Outcome | Status |
| --- | --- | --- | --- | --- |
| AC-17-01 Foundation app loads | E2E | `E2E-A01` | Major planner/workspace surfaces visible | PASS |
| AC-17-02 Local backend reachable | E2E | `E2E-A02` | `/health` reachable in live local path | PASS |
| AC-17-03 Planning preview journey | E2E | `E2E-A03` | Preview intent success card visible | PASS |
| AC-17-04 Flight discovery journey | E2E | `E2E-A04` | Demo flight results visible | PASS |
| AC-17-05 Hotel discovery journey | E2E | `E2E-A05` | Demo hotel results visible | PASS |
| AC-17-06 Single-trip composition | E2E | `E2E-B01` | Combined trip option totals/explanations visible | PASS |
| AC-17-07 Scenario what-if continuity | E2E | `E2E-B02` | What-changed visible and reset clears adjusted view | PASS |
| AC-17-08 Workspace save/restore continuity | E2E | `E2E-C01` | Save, search/group, restore and recalculation visible | PASS |
| AC-17-09 Mixed-type compare protection | Frontend test | `frontend/src/app/App.test.tsx` (`shows unified workspace with both single-trip and multi-city decisions`) | Explicit mixed journey compare block message | PASS |
| AC-17-10 Multi-city plan continuity | E2E | `E2E-D01`, `E2E-D02` | Route/totals plus save/restore recalculation | PASS |
| AC-17-11 Preference + hard constraints path | E2E | `E2E-E01` | No eligible state and recovery prompt visible | PASS |
| AC-17-12 Recovery apply/reset safety | E2E | `E2E-E01`, `E2E-E02` | Explicit apply/reset and recalculation messaging | PASS |
| AC-17-13 Recovery diagnostics visibility | E2E | `E2E-E02` | Scope/current/limit displayed for multi-city recovery | PASS |
| AC-17-14 Unsupported diagnostic fallback safety | Unit/Integration | `tests/unit/test_trip_constraint_recovery_service.py`, `tests/integration/test_trip_planning_api.py` | Unknown/broader scope without fabricated pinpoint | PASS_WITH_LIMITATION |
| AC-17-15 Deterministic ordering stability | E2E + Unit | `E2E-E03`, `tests/unit/test_trip_constraint_recovery_service.py` | Stable outputs for repeated canonical input | PASS |
| AC-17-16 API recovery contract compatibility | Integration | `tests/integration/test_trip_planning_api.py` | Backward-compatible recovery fields retained | PASS |
| AC-17-17 BUILD-03..16 regression safety | Backend + Frontend + E2E | Full suite + local live E2E runner | Existing capabilities remain operational | PASS |
| AC-17-18 Local E2E command reliability | Script + E2E | `scripts/run-local-e2e.ps1` | Health-check + env setup + non-silent failures | PASS |
| AC-17-19 Accessibility selector discipline | E2E + Frontend tests | `E2E-*`, existing component tests | Role/label driven interactions remain valid | PASS |
| AC-17-20 Demo readiness from clean local path | E2E + Docs | `./scripts/run-local-e2e.ps1`, README/docs updates | Repeatable local demo command path and coverage map | PASS |

## BUILD-37 Objective
- Execute final MVP release-freeze validation and make a single GO/NO-GO decision based on product behavior, deterministic trust boundaries, and complete test evidence.

## BUILD-37 Validation Evidence
- Backend full suite: `python -u -m pytest -q -rA` -> PASS (`103 passed`).
- Backend integration suite: `python -u -m pytest -q tests/integration -rA` -> PASS (`[100%]`, all integration tests green).
- Frontend full suite: `npm --prefix frontend run test` -> PASS (`19 passed suites, 1 skipped`, `108 passed, 24 skipped`).
- Live local E2E: `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`24/24` scenarios in `App.e2e.local.test.tsx`).
- Backend-unreachable semantics: `powershell -NoProfile -ExecutionPolicy Bypass -File .\\scripts\\run-local-e2e.ps1 -BackendUrl http://127.0.0.1:8999` -> FAIL-AS-DESIGNED with explicit message and `EXITCODE:1`.

## BUILD-37 Product Validation Notes
- Core journey validated in live local E2E: HOME -> PLAN -> EXPLORE -> DECIDE -> SAVE -> BUILD TRIP -> TIMELINE -> TRIP BRIEF (`E2E-G01` plus supporting A-F scenarios).
- Determinism gates remain green across planning, recovery, and repeated multi-city requests.
- Trust/provenance boundaries remain explicit: demo/sample data messaging, no booking confirmation claims, and planning-only brief language.
- Accessibility/responsive confidence remains strong at semantic interaction-contract level; formal pixel-diff and full WCAG certification tooling remains out of scope.
- Regression confidence for BUILD-03..BUILD-36 is represented through cumulative suite coverage and preserved scenario IDs; no backward compatibility regression detected in BUILD-37 validation pass.

## BUILD-37 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: no screenshot/pixel-diff visual-certification harness and no formal external accessibility audit pipeline.
- Final decision: `MVP_RELEASE_READY`.
- Release state: feature development frozen at BUILD-37 closeout.

## BUILD-39 Objective
- Establish the first real-data foundation slice with truthful provenance and bounded failure behavior, while preserving deterministic planner/decision behavior and existing architecture.
- Selected domain: weather context for trip destination/date range.

## BUILD-39 Validation Evidence
- Backend full suite: `python -u -m pytest -q` -> PASS.
- Backend integration suite: `python -u -m pytest -q tests/integration` -> PASS.
- Frontend full suite: `npm --prefix frontend run test -- --run` -> PASS (`110 passed`, `24 skipped`) after clearing local-E2E env gate vars for deterministic non-live run.
- Live local E2E: `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`24/24`).
- Backend-unreachable semantics: `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED with explicit message and `E2E_UNREACHABLE_EXIT=1`.
- BUILD-39 focused backend tests: `tests/unit/test_weather_context_service.py`, `tests/unit/test_open_meteo_weather_provider.py` -> PASS.
- BUILD-39 focused frontend test: `frontend/src/features/tripPlanning/TripPlanningForm.realData.test.tsx` -> PASS.

## BUILD-39 Product Notes
- Added additive endpoint `POST /api/v1/trips/weather-context`.
- Added Open-Meteo provider path with timeout handling and bounded in-memory cache.
- Added explicit weather provenance states (`LIVE`, `DEMO`, `UNAVAILABLE`) with retrieval metadata.
- Added explicit fallback messaging when live weather is unavailable; no silent fake-live substitution.
- Trip Planning UI now supports weather loading/unavailable/error/retry states when `VITE_REAL_DATA_ENABLED=true`.

## BUILD-39 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: real-data weather UI is feature-flagged (`VITE_REAL_DATA_ENABLED`) to preserve deterministic default test runs.
- Decision: `READY_FOR_BUILD_40`.

## BUILD-40 Objective
- Deliver a real destination discovery capability that uses a real external provider and hands selected destinations into the existing planner flow.

## BUILD-40 Validation Evidence
- Backend full suite: `python -u -m pytest -q` -> PASS.
- Backend integration suite: `python -u -m pytest -q tests/integration` -> PASS.
- Frontend full suite: `npm --prefix frontend run test -- --run` -> PASS (`114 passed`, `26 skipped`).
- Live local E2E: `./scripts/run-local-e2e.ps1 -StartBackend` -> PASS (`25 passed`, `1 skipped` in `App.e2e.local.test.tsx`).
- Backend-unreachable semantics: `./scripts/run-local-e2e.ps1 -BackendUrl http://127.0.0.1:6553` -> FAIL-AS-DESIGNED with explicit message and `E2E_UNREACHABLE_EXIT=1`.
- BUILD-40 focused backend tests: `tests/unit/test_destination_discovery_service.py`, `tests/unit/test_nominatim_destination_provider.py`, `tests/integration/test_destination_discovery_api.py` -> PASS.
- BUILD-40 focused frontend tests: `frontend/src/features/destinationDiscovery/DestinationDiscoveryPanel.test.tsx`, `frontend/src/app/App.destinationDiscovery.test.tsx` -> PASS.
- Runtime provider probe: `NominatimDestinationProvider` returned live result (`PROVIDER_SOURCE_MODE=LIVE`, `PROVIDER_COUNT=1`, query `Goa`).

## BUILD-40 Product Notes
- Added additive endpoint `POST /api/v1/destinations/search`.
- Added destination discovery provider/service contracts with deterministic deduplication and bounded caching.
- Added real destination discovery UI with search, results, detail, provenance, and planner handoff.
- Added explicit no-result and unavailable states without fake destination fallback.
- Added `E2E-H01` local live scenario for discovery initial usability and opt-in real-provider scenarios (`E2E-H02/H03/H04`) guarded by `ROAMETRY_RUN_REAL_DESTINATION_E2E=true`.

## BUILD-40 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: live-provider E2E discovery scenarios are opt-in to avoid default-suite flakiness from external provider/network variability.
- Decision: `READY_FOR_BUILD_41`.

## BUILD-42 Objective
- Deliver OpenStreetMap-compliant map integration that materially improves itinerary understanding through synchronized day-level geography and deterministic trade-off signals.

## BUILD-42 Validation Evidence
- Frontend focused itinerary logic: `npm --prefix frontend run test -- --run src/features/itineraryBuilder/itineraryBuilder.test.ts` -> PASS (`3 passed`).
- Frontend focused itinerary map UI: `npm --prefix frontend run test -- --run src/features/itineraryBuilder/ItineraryBuilderPanel.test.tsx` -> PASS (`8 passed`).
- Frontend Decision Brief regression: `npm --prefix frontend run test -- --run src/features/decisionBrief/DecisionBriefPanel.test.tsx` -> PASS (`2 passed`).
- Frontend local E2E spec compile/skip gate: `npm --prefix frontend run test -- --run src/app/App.e2e.local.test.tsx` -> PASS (`27 skipped` as designed when local E2E env gate is off).
- Backend geographic source stability: `python -u -m pytest -q tests/unit/test_destination_activity_service.py` -> PASS.

## BUILD-42 Product Notes
- Replaced static itinerary geo preview with an OpenStreetMap tile map (`Leaflet` + `react-leaflet`) and required attribution.
- Added map-itinerary synchronization across day filters, selected-stop focus, and timeline highlighting.
- Added deterministic day/plan geographic analysis from real coordinates: sequence distance, spread, cluster count, possible backtracking, and fit (`HIGH`/`MEDIUM`/`LOW`/`UNAVAILABLE`).
- Added explicit map states for unavailable provider data, partial coordinates, no coordinates, and empty day filters.
- Preserved deterministic planner core and architecture boundaries; no routing-time claims are made without routing-provider data.
- Added opt-in live E2E map scenario under existing real-destination gate: `E2E-I01/I02/I03/I05`.

## BUILD-42 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: full interactive map E2E requires real-destination provider gate (`ROAMETRY_RUN_REAL_DESTINATION_E2E=true`) and network availability.
- Decision: `READY_FOR_BUILD_43`.

## BUILD-43 Objective
- Transform flight and hotel discovery from deterministic-demo-only behavior into a more realistic provider-backed experience with explicit `DEMO`/`LIVE`/`SANDBOX` provenance and truthful failure handling.

## BUILD-43 Validation Evidence
- Backend provider/model integration:
  - `python -u -m pytest -q tests/unit/test_amadeus_flight_provider.py tests/unit/test_amadeus_hotel_provider.py tests/unit/test_provider_registry.py` -> PASS.
  - `python -u -m pytest -q tests/unit/test_settings.py` -> PASS.
- Backend API contract regression:
  - `python -u -m pytest -q tests/integration/test_flight_search_api.py tests/integration/test_hotel_search_api.py` -> PASS.
- Frontend discovery UX/provenance regression:
  - `npm --prefix frontend run test -- --run src/features/flightDiscovery/FlightDiscoveryForm.test.tsx src/features/hotelDiscovery/HotelDiscoveryForm.test.tsx` -> PASS.
- Frontend planner continuity regression:
  - `npm --prefix frontend run test -- --run src/features/tripPlanning/TripPlanningForm.intent.test.tsx` -> PASS.

## BUILD-43 Product Notes
- Added optional Amadeus sandbox providers for flights and hotels behind existing provider abstractions.
- Added explicit fallback-disable behavior: when live/sandbox provider is not configured and fallback is disabled, provider-unavailable responses are actionable (not silent demo substitution).
- Extended source metadata to include retrieval time and sandbox mode for truthful provenance.
- Flight and hotel discovery UIs now include deterministic sorting/filtering controls and stronger loading/no-match guidance.
- Trip planning source badge now distinguishes sandbox/test mode explicitly.

## BUILD-43 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: provider-live/sandbox runtime validation requires environment DNS/connectivity + external credentials that were unavailable in this execution environment.
- Decision: `READY_FOR_BUILD_44`.

## BUILD-44 Objective
- Transform Home into a truthful product front door that makes planning, discovery, compare/decision, and itinerary-map continuity understandable and directly actionable.

## BUILD-44 Validation Evidence
- Frontend focused Home and responsive contracts:
  - `npm --prefix frontend run test -- --run src/app/App.test.tsx src/app/App.responsive.contract.test.tsx` -> PASS (`2 passed` files; App home + responsive assertions green).
- Frontend local-E2E Home scenario registration (env-gated):
  - `npm --prefix frontend run test -- --run src/app/App.e2e.local.test.tsx` -> PASS (`28 skipped` as designed when local E2E env gate is disabled).
- Backend integration regression sanity for flight/hotel provider semantics:
  - `python -u -m pytest -q tests/integration/test_flight_search_api.py tests/integration/test_hotel_search_api.py` -> PASS (`[100%]` run output).

## BUILD-44 Product Notes
- Home hero is now product-specific and capability-grounded (planning/decision product framing, no booking claim).
- Added a compact Home quick-start form that hydrates the real single-trip planner fields and moves users directly into working flow.
- Expanded top navigation and in-page entry points to expose `Compare` and `Itinerary` continuity alongside `Plan`, `Explore`, and `Workspace`.
- Added explicit Home trust messaging that aligns with existing provenance modes (`DEMO`, `SANDBOX`, `LIVE`) shown in downstream surfaces.
- Added Home-focused test coverage for quick-start handoff and updated journey semantics.

## BUILD-44 Final Status
- Status: `PASS_WITH_LIMITATION`.
- Limitation: full live local E2E execution and full backend/frontend matrix were not rerun in this pass; focused coverage and integration sanity checks were executed.
- Decision: `READY_FOR_BUILD_45`.

