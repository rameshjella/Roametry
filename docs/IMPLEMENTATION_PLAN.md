# Implementation Plan

## Build Sequence
1. BUILD-01 Foundation, governance, runnable shell.
2. BUILD-02 Frontend architecture decision gate and API boundary lock.
3. BUILD-03 React foundation and first end-to-end planning-preview vertical slice.
4. BUILD-04 Flight discovery + provider abstraction + deterministic canonical contract.
5. BUILD-05 Hotel discovery + provider abstraction + deterministic canonical contract.
6. BUILD-06 Cross-domain trip planning and compare orchestration.
7. BUILD-07 Deep comparison and deterministic what-if scenario decision support.
8. BUILD-08 Local-first decision workspace (save/restore/compare saved scenarios).
9. BUILD-09 Decision intelligence workspace (organize/filter/refine saved decisions).
10. BUILD-10 Decision Accelerator (quick presets, session baseline memory, compact decision summary, clearer what-changed).
11. BUILD-11 Multi-City Journey Planner (coherent leg+stay planning with bounded deterministic composition).
12. BUILD-12 Multi-City Decision Continuity (schema evolution, multi-city save/restore/recalculate, compatible comparison continuity).
13. BUILD-13 Unified Decision Workspace (single-trip and multi-city decisions managed from one central workspace context).
14. BUILD-14 Constraint-Aware Trip Intelligence (deterministic hard constraints, soft preferences, avoid penalties, and explainable ranking).
15. BUILD-15 Constraint Relaxation and Decision Recovery (bounded non-destructive what-if relaxations with explicit user-apply semantics).
16. BUILD-16 Recovery Validation and Multi-City Constraint Diagnostics (live local E2E execution path + truthful structured affected-scope diagnostics).
17. BUILD-17 Product Quality Gate and Traceable End-to-End Validation (named local E2E scenarios, acceptance traceability, and regression-safe demo readiness).
18. BUILD-18 Product Quality and Demo Hardening (close remaining practical quality validation gaps, strengthen demo reliability evidence, and preserve architecture/contracts).
19. BUILD-19 Product Hardening and Demo Reliability (evidence-driven reliability hardening, failure semantics clarity, and release-confidence validation for BUILD-20 readiness).
20. BUILD-20 Product Experience and UX Elevation (coherent journey-first UX polish, visual hierarchy consistency, and demo storytelling improvements without domain expansion).
21. BUILD-21 Visual Quality, Responsive Assurance and Release Polish (targeted visual consistency and narrow-screen hardening with full regression evidence).
22. BUILD-22 Visual Confidence and Responsive Validation Hardening (zero-dependency visual/responsive validation uplift plus bounded CSS hardening without domain changes).
23. BUILD-23 Deterministic Trip Decision Brief (primary signal, reasons, trade-offs, baseline-aware decision context, and compare-safe decision guidance without new scoring engines).
24. BUILD-24 Baseline Context Deepening and Decision Brief Continuity (truthful baseline provenance, restore continuity, and deterministic scenario coverage hardening without contract/schema changes).
25. BUILD-25 Release Evidence Closure and Baseline Decision-Brief Validation Hardening (conclusive full-suite execution evidence, live E2E closure including F04/F06/F08, and fail-fast unreachable-backend semantics revalidation).
26. BUILD-26 Product Reality Reset and Value Transformation (product hierarchy uplift, stronger conversion-oriented CTAs, and decision-flow coherence).
27. BUILD-27 World-Class App Shell and Home Experience (premium first-impression shell, clear navigation hierarchy, and stronger home-to-planner continuation path).
28. BUILD-28 Trip Intent and Planning Experience (intent-first planner flow, clearer MUST/PREFER/AVOID semantics, and confidence-focused planning interactions).
29. BUILD-29 Results and Discovery Experience (decision-ready result hierarchy, premium brief framing, explicit trade-offs, and provenance-forward discovery surfaces).
30. BUILD-39 Real Data Foundation (Open-Meteo weather context integration with truthful provenance, fallback safety, and trip-planning UI exposure).
31. BUILD-40 Real Destination Discovery (real provider-backed destination search, detail, and planner handoff using normalized contracts).
32. BUILD-42 Maps + Geographic Experience (OpenStreetMap map integration, itinerary synchronization, and deterministic geographic trade-off signals).
33. BUILD-43 Realistic Flight/Hotel Experience (optional sandbox provider integration, provenance-first UX, and realistic search-result controls).
34. BUILD-44 World-Class Home/Landing Experience (product-first front door, truthful capability framing, and direct CTA handoffs into existing planning/discovery/decision flows).

## BUILD-44 Scope Lock
- Preserve existing architecture and runtime boundaries; BUILD-44 is a product-entry and UX/IA build, not a backend capability rewrite.
- Keep Home actions meaningful: every primary CTA must route into existing working flows (`TripPlanningForm`, `DestinationDiscoveryPanel`, `DecisionWorkspace`, itinerary builder path).
- Add a concise Home quick-start intent form that hydrates the real planner; do not duplicate planner or add fake submission behavior.
- Keep data-truth semantics explicit in Home copy (planning product, not booking engine) and rely on existing provenance labels in domain surfaces.
- Improve discoverability for comparison, workspace continuity, and itinerary/map journey from Home without new API contracts.
- Add focused frontend tests for Home hierarchy, CTA handoff, navigation, and responsive behavior; keep local E2E scenario coverage additive and env-gated.

## BUILD-43 Scope Lock
- Preserve architecture boundaries (`React -> API client -> FastAPI -> services -> providers`).
- Add optional real/sandbox provider adapters for flight and hotel discovery through existing provider interfaces.
- Keep deterministic demo providers as explicit fallback, never masquerading as live data.
- Surface actionable unavailable states when credentials/config are missing and fallback is disabled.
- Add deterministic, data-backed sorting/filtering controls for flight and hotel result usability.
- Keep trip-planning and Decision Brief canonical logic unchanged except for consuming updated provenance/source modes.

## BUILD-42 Scope Lock
- Integrate OpenStreetMap-compliant map rendering into itinerary flow using existing canonical itinerary state.
- Preserve deterministic planning core and architecture boundaries (React -> API clients -> FastAPI -> services -> providers).
- Add day filter, selected stop focus, and map-itinerary synchronization through shared state.
- Add deterministic geographic grouping/spread/backtracking analysis from real coordinates only.
- Keep map trade-off labels truthful: planned sequence only, no fabricated routing times.
- Keep default automated runs deterministic; live-provider map enrichment remains bounded and explicit.

## BUILD-39 Scope Lock
- Select one real-data domain only: destination/date weather context.
- Keep existing planner/scoring/recovery engines canonical; no second ranking system.
- Add provider-isolated weather path: `WeatherContextService` -> `WeatherProvider` -> `OpenMeteoWeatherProvider`.
- Add explicit provenance states (`LIVE`, `DEMO`, `UNAVAILABLE`) and retrieval metadata.
- Keep deterministic demo reliability with explicit demo fallback messaging when live provider fails.
- Add bounded request behavior (timeout + short in-memory cache + bounded cache size).
- Expose weather context in an existing journey (single-trip planning) with loading/unavailable/retry UI states.
- Keep tests deterministic by default; no mandatory live external dependency for normal suites.

## BUILD-40 Scope Lock
- Add dedicated destination discovery capability using one verified real provider under ₹0 constraints.
- Keep architecture additive: API route -> destination discovery service -> destination provider.
- Normalize provider payloads into canonical destination contracts with deterministic deduplication/order.
- Preserve explicit provenance/freshness metadata on discovery responses.
- Integrate `Plan this destination` into existing single-trip planner without creating a second planning engine.
- Add user-safe unavailable/no-result/loading states; do not silently replace live failures with fake destination data.
- Keep default test suite deterministic; gate live-provider E2E discovery scenarios as opt-in.

## BUILD-06 Scope Lock
- Add canonical trip request/response contracts.
- Add `TripPlanningService` orchestration boundary (no flight/hotel coupling).
- Add `POST /api/v1/trips/plan` API route.
- Add dedicated Trip Planning frontend flow via `tripPlanningApi.ts`.
- Add deterministic trip-option composition, ordering, pricing, and explanation.
- Add partial-result handling and domain outcome metadata.
- Add regression-safe backend/frontend tests.

## BUILD-07 Scope Lock
- Add TripOption selection and max-3 compare guardrails.
- Add deep comparison UI with progressive detail and responsive accessibility.
- Add scenario endpoint contract and `TripScenarioService` orchestration.
- Add deterministic original-vs-adjusted delta and decision-signal outputs.
- Add scenario-focused backend/frontend/E2E tests.

## BUILD-08 Scope Lock
- Add saved scenario canonical schema with versioning.
- Add repository abstraction plus browser-local adapter.
- Add save, restore, rename, delete, and modified-state UX.
- Add saved-scenario comparison with deterministic difference summaries.
- Keep backend endpoints unchanged; no persistence API, no database.

## BUILD-09 Scope Lock
- Add deterministic search/group/filter/sort controls for saved scenarios.
- Add baseline/reference semantics in saved-scenario comparison.
- Add compact deterministic change indicators and polished no-match states.
- Preserve local-first repository abstraction and existing schema version.

## BUILD-10 Scope Lock
- Add deterministic quick decision presets to saved-scenario comparison: Lowest Cost, Best Balance, Comfort, and conditional Best Value.
- Persist selected baseline for the current browser session behind a dedicated abstraction; no backend persistence.
- Add compact decision summary strip and clearer decision signals derived from canonical fields.
- Improve what-changed wording with safe percentage handling and missing-data safeguards.
- Keep comparison cap at 3 and preserve BUILD-03..09 API/service boundaries.

## BUILD-11 Scope Lock
- Add canonical multi-city contracts for ordered travel legs and stays.
- Add `MultiCityPlanningService` as orchestration boundary reusing `FlightSearchService` and `HotelSearchService`.
- Add `POST /api/v1/trips/multi-city/plan` as the dedicated API surface.
- Add deterministic multi-city validation (continuity, chronology, stay compatibility) before unnecessary provider calls.
- Add bounded composition strategy with conservative candidate limits and deterministic ranking.
- Add dedicated React multi-city journey builder and result cards without rewriting existing single-trip or workspace flows.

## BUILD-12 Scope Lock
- Extend existing Decision Workspace schema/repository for explicit single vs multi-city planning type.
- Preserve backward compatibility for legacy saved single-trip records.
- Add multi-city save/update/discard/restore continuity using existing `SaveScenarioDialog` and repository abstraction.
- Restore multi-city decisions through deterministic recalculation via existing BUILD-11 endpoint.
- Keep comparison deterministic and prevent incompatible cross-type compare selection.

## BUILD-13 Scope Lock
- Keep one unified Decision Workspace for both `SINGLE_TRIP` and `MULTI_CITY` records.
- Preserve schema version 2 and existing local-first repository abstractions.
- Keep deterministic search/filter/group/sort across mixed journey types with explicit journey-type controls.
- Preserve same-type compare, explicitly block mixed-type compare with actionable guidance, and keep max compare selection at 3.
- Keep restore type-aware: single-trip via `/api/v1/trips/plan`, multi-city via `/api/v1/trips/multi-city/plan`, with safe selected-option reconciliation.

## BUILD-14 Scope Lock
- Introduce a canonical typed `TravelPreferenceProfile` with explicit hard constraints, soft preferences, avoid preferences, and priority.
- Add deterministic application-layer evaluation/scoring service that composes existing trip planners; no provider bypass.
- Add versioned preference-aware endpoints: `/api/v1/trips/plan-with-preferences` and `/api/v1/trips/multi-city/plan-with-preferences`.
- Keep existing planning/scenario endpoints backward-compatible and unchanged.
- Add compact shared Trip Preferences UI for single-trip and multi-city planners with Must/Prefer/Avoid semantics.
- Persist optional preference intent in Decision Workspace records for restore/recalculate continuity without replaying stale scores.

## BUILD-15 Scope Lock
- Add dedicated `TripConstraintRecoveryService` that composes existing preference-aware planning orchestration.
- Add typed recovery API contract and endpoint: `POST /api/v1/trips/recovery`.
- Generate bounded single-constraint relaxation suggestions deterministically; no automatic constraint changes.
- Keep original request and preference profile immutable during recovery evaluation.
- Add explicit frontend recovery panel with apply/reset actions and warning language.
- Treat applied relaxation as user-modified planning state; persist only explicit user-applied preference changes.

## BUILD-16 Scope Lock
- Preserve BUILD-15 recovery behavior and ranking while adding structured diagnostics to recovery suggestions.
- Improve multi-city recovery scope precision (leg/stay/multi-entity/journey-wide) only when canonical data supports it.
- Keep fallback scope truthful when pinpoint diagnosis is unsupported.
- Preserve current architecture boundaries (no provider bypass, no frontend business-rule duplication).
- Add repeatable local E2E command path with backend reachability checks while keeping explicit env gate.

## BUILD-17 Scope Lock
- Preserve existing product behavior and architecture; prioritize quality-gate traceability over net-new feature design.
- Split local live E2E into finer named scenarios with stable IDs and meaningful journey-level assertions.
- Keep `scripts/run-local-e2e.ps1` as canonical local live-E2E entry point with explicit failure semantics.
- Map BUILD-17 acceptance criteria to unit/integration/E2E layers using existing documentation mechanisms.
- Re-verify BUILD-03..BUILD-16 regressions through backend, frontend, and local live-E2E command paths.

## BUILD-18 Scope Lock
- Preserve BUILD-17 architecture and runtime contracts; focus on quality hardening and release evidence.
- Add a stable live local E2E scenario for mixed journey-type comparison protection and same-type recovery continuity.
- Keep unsupported recovery pinpoint fallback truthful: validate broad-scope UI behavior and preserve unit/integration-first coverage where deterministic live triggers are non-practical.
- Re-verify required backend/frontend/integration/live suites with explicit pass/fail evidence.
- Update existing ledger/docs with AC-18 and GATE-01..GATE-17 status mapping, including limitations.

## BUILD-19 Scope Lock
- Preserve BUILD-18 architecture, contracts, and deterministic behavior; BUILD-19 is hardening-only.
- Validate complete journey reliability through existing named live local E2E scenarios and layered unit/integration/frontend evidence.
- Harden local E2E failure semantics so backend-unreachable failures remain explicit, concise, and non-zero without noisy script traces.
- Re-run full backend, integration, frontend, live local E2E, and unreachable-backend checks as release evidence.
- Publish AC-19 and GATE-01..GATE-17 evidence in the existing phase ledger, including honest non-blocking limitations.

## BUILD-20 Scope Lock
- Preserve BUILD-19 architecture/contracts/deterministic domain behavior; BUILD-20 is UX elevation, not capability expansion.
- Improve product coherence across entry, planning, preferences, recovery, workspace, and comparison through lightweight reusable UI patterns.
- Clarify journey context and next actions (`discover -> plan -> refine -> compare -> decide`) without adding new backend domains.
- Keep all existing E2E scenario IDs and deterministic assertions operational; update tests only where UX structure legitimately changed.
- Re-run full backend/integration/frontend/live E2E matrix and document AC-20 and GATE-01..GATE-25 evidence in existing docs.

## BUILD-22 Scope Lock
- Preserve BUILD-21 architecture, API contracts, persistence contracts, deterministic scoring/ranking/recovery, and existing E2E semantics.
- Inspect and explicitly decide whether screenshot/pixel tooling is justified under ₹0 and maintenance constraints before adding dependencies.
- Prefer zero-dependency validation hardening when pixel tooling would create more burden than value.
- Improve responsive/visual reliability on highest-value surfaces (planner/workspace/preferences/recovery/comparison/dialog actions) with minimal CSS and test changes.
- Re-run full backend/integration/frontend/live E2E matrix plus unreachable-backend failure semantics and record AC-22/GATE evidence in existing docs.

## BUILD-23 Scope Lock
- Reuse canonical planning/preference/constraint data already available in existing trip and multi-city responses.
- Add a typed deterministic Decision Brief derivation contract and UI surface; do not add AI/LLM behavior.
- Keep hard-constraint eligibility absolute in decision signaling (ineligible options cannot be framed as primary recommendations).
- Integrate Decision Brief into single-trip results, multi-city results, and Decision Workspace saved-scenario comparison flow.
- Preserve existing endpoints/contracts and avoid backend architecture/persistence rewrites unless strictly required.
- Add deterministic Decision Brief unit tests and additive local E2E scenarios (`E2E-F*`) while preserving existing `E2E-A..E` coverage.

## BUILD-24 Scope Lock
- Preserve BUILD-23 architecture/contracts/endpoints/schema and deterministic scoring/ranking/recovery behavior.
- Deepen Decision Brief baseline continuity by reusing legitimate saved/workspace context only.
- Keep baseline provenance explicit and no-baseline behavior actionable without fabricating values.
- Keep restore semantics canonical: recalculate through planner APIs; do not trust persisted computed summaries.
- Add only legitimate deterministic E2E baseline-continuity scenarios and keep prior E2E inventory intact.
- Avoid new dependencies, AI runtime, paid services, or architecture expansion.

## BUILD-25 Scope Lock
- Preserve BUILD-24 implementation and architecture/contracts/schema as authoritative; BUILD-25 is evidence closure, not feature expansion.
- Revalidate full matrix with explicit captured outcomes: backend, integration, frontend, live local E2E, and unreachable-backend failure semantics.
- Confirm `E2E-F04`, `E2E-F06`, and `E2E-F08` pass in the same live inventory run and keep all existing `E2E-A..F` scenarios intact.
- Do not weaken assertions; classify instability root cause (product/test/harness/environment) before any fix.
- Keep deterministic Decision Brief baseline behavior unchanged; add only minimal hardening if execution evidence exposes a real defect.
- Keep ₹0, no new dependencies, no AI runtime additions, and no architecture expansion.

## BUILD-27 Scope Lock
- Preserve BUILD-26 planner/workspace/recovery domain behavior, API contracts, and deterministic scoring/ranking semantics.
- Upgrade global shell and home surfaces first (identity, nav, active state, contextual title, CTA hierarchy, recent-decision continuity).
- Keep scope frontend-first (`App.tsx`, CSS, focused tests); avoid backend/domain rewrites.
- Add focused automated coverage for shell navigation, CTA accessibility, and responsive menu interaction contracts.
- Re-run full backend/integration/frontend/live-E2E matrix and unreachable-backend failure semantics before closure.
- Keep INR-0 constraints: no paid assets/services and no new runtime AI dependencies.

## BUILD-28 Scope Lock
- Preserve BUILD-27 shell improvements and existing deterministic planning/preference/recovery behavior.
- Reframe planner UX around user intent (where/when/who/what matters) without changing endpoint contracts or scoring logic.
- Keep MUST/PREFER/AVOID semantics exact; only improve language, grouping, and visual clarity.
- Add concise pre-plan intent summaries for single-trip and multi-city planners using entered data only.
- Replace planner primary submit labels with outcome-oriented CTA (`Find my options`) and keep loading/error messaging truthful.
- Re-run full backend/integration/frontend/live-E2E matrix and unreachable-backend failure semantics before closure.

## BUILD-29 Scope Lock
- Preserve BUILD-28 intent-first planner flows and all deterministic domain contracts/endpoints.
- Upgrade results hierarchy across flight/hotel/trip/multi-city and Decision Brief to improve decision speed without duplicating scoring logic.
- Reuse canonical ranking, preference-fit, eligibility, cost, duration, stops, and provenance metadata exactly as produced today.
- Improve empty/partial/unavailable states to explain why outcomes are limited and what user changes are actionable.
- Add focused tests for result hierarchy, decision brief integration cues, provenance visibility, and state messaging.
- Re-run full backend/integration/frontend/live-E2E matrix and unreachable-backend failure semantics before closure.

## Dependencies Between Builds
- BUILD-06 depends on BUILD-04 and BUILD-05 domain services and provider boundaries.
- Later builds depend on BUILD-06 trip orchestration contracts and tests.

## Quality Gates Per Build
- Runnable application state maintained.
- Acceptance criteria evaluated and documented.
- Automated tests added and passing.
- Documentation and ledger updated.
- Architecture boundaries remain explicit and uncoupled.
- Vertical slices must demonstrate user-to-API-to-application roundtrip behavior.
