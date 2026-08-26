# Locked Decisions and Constraints

## Locked Decisions
- Python is the implementation language.
- Modular monolith architecture is retained.
- Demo mode must run without paid services.
- Build sequence is controlled and incremental.

## Frontend Architecture Decision - BUILD-02
**Decision**: Do not continue with Streamlit as the final customer frontend. Lock React (TypeScript) + Python FastAPI API boundary.

### Weighted Decision Matrix
Scoring scale: 1 (weak) to 5 (strong).

| Criterion | Weight | Streamlit | React + Python API | Vue + Python API | HTML/CSS/JS + Python API |
| --- | ---: | ---: | ---: | ---: | ---: |
| Customer UX quality ceiling | 5 | 2 | 5 | 4 | 3 |
| Product flexibility and complex interactions | 5 | 2 | 5 | 4 | 2 |
| Production readiness | 5 | 3 | 5 | 4 | 3 |
| Responsive/mobile UX | 5 | 2 | 5 | 4 | 3 |
| Rich cards/maps/timeline/what-if UX | 5 | 2 | 5 | 4 | 2 |
| API-first integration quality | 4 | 3 | 5 | 5 | 3 |
| Maintainability at scale | 4 | 3 | 4 | 4 | 2 |
| AI-credit efficiency (initial) | 4 | 5 | 3 | 3 | 4 |
| AI-credit efficiency (long-term rework risk) | 4 | 2 | 4 | 4 | 2 |
| Zero-budget viability | 4 | 5 | 4 | 4 | 5 |
| Development speed to robust product | 4 | 3 | 4 | 4 | 2 |
| Future migration risk | 4 | 2 | 5 | 4 | 2 |
| **Weighted total** |  | **113** | **214** | **187** | **125** |

### Candidate Assessment Summary
- **Streamlit**: Excellent for quick demos and Python-first experiments, but constrained for premium UX, custom component depth, advanced responsive behavior, and complex what-if/itinerary manipulation.
- **React + Python API**: Best fit for high-fidelity UX, rich interaction model, mature component/testing ecosystem, and lower long-term migration risk.
- **Vue + Python API**: Strong option; slightly lower ecosystem breadth and hiring/tooling momentum for this program versus React.
- **Plain HTML/CSS/JS + Python API**: Lowest dependency overhead, but scaling interactions/state/testing introduces high maintenance and rework risk.

## BUILD-03 Vertical Slice Decisions
- `POST /api/v1/planning/preview` is the first real application endpoint.
- Route handlers remain thin and delegate to `PlanningPreviewService`.
- Deterministic validation and normalization are performed in the application service.
- Error contract is standardized as:
  - `error.type`
  - `error.message`
  - `error.details[]`
- Response explicitly declares foundation scope (`BUILD-03_FOUNDATION`) and avoids fake travel results.

## AI-Credit and Cost Implications (Qualitative)
| Candidate | Initial effort | Ongoing complexity | Debug/testing burden | Rework/migration risk |
| --- | --- | --- | --- | --- |
| Streamlit | LOW | MEDIUM-HIGH | MEDIUM | HIGH |
| React + Python API | MEDIUM | MEDIUM | MEDIUM | LOW |
| Vue + Python API | MEDIUM | MEDIUM | MEDIUM | MEDIUM |
| HTML/CSS/JS + Python API | LOW-MEDIUM | HIGH | HIGH | VERY HIGH |

## Migration Implications from BUILD-01/02 to BUILD-03
- **Keep**: config, logging, tests, modular package boundaries, governance docs.
- **Add**: React workspace, API client abstraction, planning-preview endpoint, application service.
- **Do not add yet**: providers, agents, TripState orchestration, database, LLM, booking flows.

## Constraints
- No fake claim of implemented travel capabilities.
- No hardcoded secrets or API keys.
- No unnecessary dependency expansion.
- Preserve working repository content before extending.

## Deferred Decisions
- Final React routing and multi-page information architecture.
- First real domain provider interfaces and adapters.
- Persistence/database implementation strategy.
- AI/LLM integration details and model policies.

## BUILD-04 Flight Discovery Decisions
- `POST /api/v1/flights/search` is the first real travel-domain endpoint.
- Route handlers stay thin and delegate to `FlightSearchService`.
- Canonical flight contracts are provider-independent and consumed directly by frontend.
- Provider boundary is introduced as `FlightProvider`; BUILD-04 connects only `DemoFlightProvider`.
- Demo provider output is deterministic, offline-safe, and explicitly labeled as demo.
- Source metadata is mandatory (`source.source_mode`, `provider_id`, `provider_name`).
- Deterministic ordering strategy is locked for BUILD-04: price, duration, then stops.

## BUILD-05 Hotel Discovery Decisions
- `POST /api/v1/hotels/search` is the second real travel-domain endpoint.
- Hotel domain remains independent from flight domain; no cross-domain aggregation yet.
- Route handlers stay thin and delegate to `HotelSearchService`.
- Canonical hotel contracts are provider-independent and consumed directly by frontend.
- Provider boundary is introduced as `HotelProvider`; BUILD-05 connects only `DemoHotelProvider`.
- Demo provider output is deterministic, offline-safe, and explicitly labeled as demo.
- Hotel pricing semantics are explicit: nightly price, nights, total stay price.
- Deterministic ordering strategy is locked for BUILD-05: total stay price, demo rating, distance.

## BUILD-06 Trip Planning Decisions
- `POST /api/v1/trips/plan` is the first cross-domain planning endpoint.
- Cross-domain relationships are owned only by `TripPlanningService`.
- `TripPlanningService` invokes `FlightSearchService` and `HotelSearchService` only; it never calls providers directly.
- Public contract is trip-centric (`TripPlanningRequest`, `TripPlanningResponse`, `TripOption`) rather than parallel raw domain payloads.
- Combination is bounded for usability and performance: top 3 flights, top 3 hotels, max 5 trip options.
- Trip ordering is deterministic: estimated total, flight total, hotel total, stable id.
- Partial-result behavior is explicit (`PARTIAL_SUCCESS` with domain outcomes), with HTTP 207 at API boundary.
- Pricing semantics are locked for BUILD-06:
  - `flight_total` uses canonical flight option price amount.
  - `hotel_total` uses canonical hotel total stay price.
  - `estimated_trip_total = flight_total + hotel_total`.
- No booking, payment, authentication, database, LLM, or agent framework is added in BUILD-06.

## BUILD-07 Deep Comparison and Scenario Decisions
- `POST /api/v1/trips/scenario` is introduced for deterministic what-if evaluation.
- Scenario orchestration is implemented in `TripScenarioService`; it reuses `TripPlanningService` and does not bypass domain boundaries.
- Compare selection is capped at 3 options for usability and cognitive clarity.
- Scenario controls are explicit user inputs (not inferred): travelers, rooms, budget limit, and priority.
- Priority sorting is deterministic:
  - `LOWEST_COST`: total cost first
  - `BALANCED`: retain BUILD-06 ordering
  - `COMFORT`: rating/stops/cost ordering
- Scenario responses must include original and adjusted outputs, plus deterministic delta explanations.
- No external AI/LLM, no new runtime dependency, no booking or payment behaviors.

## BUILD-08 Decision Workspace Decisions
- Persistence for saved scenarios is local-first in frontend only; no backend/database persistence is introduced.
- Browser storage access is isolated behind `DecisionWorkspaceRepository` abstraction.
- Saved scenario payload is schema-versioned and stores canonical reproducible request/scenario inputs.
- Restore always recalculates through existing planning/scenario endpoints to preserve determinism.
- Saved-scenario compare selection is capped at 3 for usability.
- Modified-state workflow is explicit: save as new or update existing, with no silent overwrite.
- Storage failures and malformed records must degrade gracefully and not break core planning flows.

## BUILD-09 Decision Intelligence Workspace Decisions
- BUILD-08 local-first persistence architecture remains unchanged.
- Search, grouping, filtering, and sorting are implemented in deterministic UI selectors.
- Saved-scenario compare flow uses explicit baseline selection for deterministic delta semantics.
- Comparison selection remains capped at 3.
- No schema change is required for BUILD-09; existing schema version remains valid.

## BUILD-10 Decision Accelerator Decisions
- Quick decision presets are deterministic UI ranking views over selected saved scenarios; they do not introduce a second backend ranking engine.
- Presets included: `LOWEST_COST`, `BEST_BALANCE`, `COMFORT`; `BEST_VALUE` is shown only when canonical VALUE fit labels exist.
- Preset tie-breaking is explicit and stable (cost components, name, id) with no random behavior.
- Baseline memory is session-level only, implemented behind a dedicated repository abstraction over `sessionStorage`.
- If stored baseline is missing/invalid/deleted, baseline state is cleared safely with visible status messaging.
- No API contract changes, no backend persistence, no schema-version bump, and no external AI/LLM dependency.

## BUILD-11 Multi-City Journey Decisions
- `POST /api/v1/trips/multi-city/plan` is introduced as the dedicated multi-city planning endpoint.
- Multi-city orchestration is owned by `MultiCityPlanningService`.
- `MultiCityPlanningService` reuses `FlightSearchService` and `HotelSearchService`; it does not call providers directly.
- Multi-city validation is deterministic and pre-search where possible (minimum legs, continuity, chronology, stay compatibility).
- Composition is bounded to avoid combinatorial explosion (top 2 flights per leg, top 2 hotels per stay, max 8 options).
- Pricing remains explicit and additive:
  - transportation total = sum(selected leg flight prices)
  - accommodation total = sum(selected stay hotel totals)
  - estimated total = transportation + accommodation
- Ranking is deterministic by priority (`LOWEST_COST`, `BALANCED`, `COMFORT`, `BEST_VALUE`) with explicit tie-breakers.
- Partial and empty outcomes are explicit; no fabricated complete journeys.
- BUILD-11 adds no paid service, no live provider, no booking/auth/payment/database, and no AI/LLM dependency.

## BUILD-12 Multi-City Decision Continuity Decisions
- BUILD-08/09/10 Decision Workspace abstractions are extended instead of replaced.
- Saved scenarios evolve to schema v2 with explicit planning type: `SINGLE_TRIP` or `MULTI_CITY`.
- Backward compatibility is preserved: legacy single-trip records without planning type are interpreted safely as `SINGLE_TRIP`.
- Save payload remains compact and canonical; provider result arrays are not persisted.
- Multi-city restore must reconstruct request state and recalculate through `POST /api/v1/trips/multi-city/plan`.
- Existing single-trip restore path remains `/api/v1/trips/plan` and is unchanged.
- Comparison across mismatched planning types is explicitly prevented in selection flow.
- No new database, no cloud persistence, no external AI/LLM dependency, no runtime framework expansion.

## BUILD-13 Unified Decision Workspace Decisions
- Decision management remains centralized in one Decision Workspace surface for both `SINGLE_TRIP` and `MULTI_CITY`.
- Journey type is explicit in saved cards, grouping, filtering, and comparison guardrails.
- Mixed-type selection is allowed for workspace management but direct comparison is explicitly blocked with a deterministic explanation.
- Sorting across mixed records keeps deterministic tie-breakers (`name`, then `id`) when primary fields tie.
- Single-trip restore now reconciles unavailable saved option ids against recalculated results, matching existing multi-city safety behavior.
- Architecture remains unchanged: no backend persistence, no state-management framework addition, no schema-version bump.

## BUILD-14 Constraint-Aware Trip Intelligence Decisions
- Preference intelligence is implemented as a deterministic application-layer orchestrator (`ConstraintAwarePlanningService`) that composes `TripPlanningService` and `MultiCityPlanningService`.
- Hard constraints remain truly hard for eligibility; soft preferences contribute bounded positive scoring; avoid preferences apply bounded deterministic penalties.
- Scoring and ranking remain deterministic and auditable with explicit tie-breakers and structured explanation metadata.
- Existing planner endpoints remain backward-compatible; new capability is exposed through dedicated versioned routes (`/plan-with-preferences`, `/multi-city/plan-with-preferences`).
- Decision Workspace persists optional preference intent only; restore always recalculates via canonical planning services and re-evaluates with current candidate sets.
- BUILD-14 introduces no provider coupling, no backend persistence, no AI/LLM service, and no paid dependency.

## BUILD-15 Constraint Relaxation and Decision Recovery Decisions
- Recovery is implemented in a dedicated application service (`TripConstraintRecoveryService`) that composes `ConstraintAwarePlanningService`.
- Recovery evaluation is strictly non-destructive: original request and original hard constraints remain authoritative until explicit user apply.
- Relaxation strategy is bounded and deterministic, limited to single-constraint adjustments over existing canonical hard constraints.
- Recovery ranking is deterministic and stable (smallest semantic relaxation, recovered eligibility, resulting cost/score, stable constraint ordering).
- Recovery suggestions are advisory metadata only; temporary suggestions are never persisted automatically.
- New API surface is additive (`POST /api/v1/trips/recovery`); existing planning/scenario endpoints remain unchanged.

## BUILD-16 Recovery Validation and Multi-City Diagnostics Decisions
- Keep BUILD-15 recovery contract backward-compatible; extend suggestion payload additively with optional structured diagnostic metadata.
- Diagnostic derivation remains owned by `TripConstraintRecoveryService` and uses canonical planner output only.
- Multi-city affected scope may be precise (`Leg N`, `Stay N`) only when canonical leg/stay fields prove the violation; otherwise fall back to broader scope (`Journey-wide`/unknown-safe fallback).
- Recovery apply/reset remains explicit and non-destructive; no automatic application of "best" suggestion.
- Local E2E remains opt-in via env gate; when gate is enabled, backend reachability failure must fail clearly (not silently skip execution).
- Introduce a narrow local script path (`scripts/run-local-e2e.ps1`) to verify backend health, set env vars, and run live E2E deterministically.

## BUILD-17 Product Quality Gate Decisions
- Local E2E scenarios must have stable named IDs (`E2E-*`) to support direct criterion-level traceability.
- E2E assertions should favor user-visible outcomes over implementation internals.
- Coverage responsibility remains layered: deterministic logic at unit/integration layers; customer journeys at live E2E layer.
- Local E2E environment gating remains available for normal frontend runs, but explicit local E2E runner usage must execute tests (not silent skips).
- BUILD-17 introduces no new runtime dependencies, no cloud test infrastructure, and no architecture boundary changes.

## BUILD-18 Product Quality and Demo Hardening Decisions
- Additive live E2E hardening is preferred over architectural/runtime modification.
- Mixed journey-type compare protection must be proven on the live local path (saved single-trip + saved multi-city + blocked compare + same-type recovery).
- Unsupported recovery pinpoint fallback remains layered when deterministic demo data cannot legitimately trigger it live; do not weaken production behavior or fabricate data just to force live coverage.
- Unknown/unsupported diagnostic scope must remain safe and broad (`Journey-wide` UI wording) without fabricated leg/stay precision.
- BUILD-18 must not add paid dependencies, AI runtime dependencies, or framework expansions.

## BUILD-19 Product Hardening and Demo Reliability Decisions
- BUILD-19 remains a reliability hardening build; no new product capability track or architecture rewrite is introduced.
- Existing named local E2E journeys remain the canonical demo-quality gate and are rerun as-is to preserve traceable regression safety.
- Local E2E failure semantics remain strict: backend-unreachable execution must fail clearly with non-zero exit and no false PASS.
- Expected backend-unreachable failures should emit concise user-facing output rather than noisy script stack-trace details.
- Unsupported recovery pinpoint fallback remains a truthful layered evidence path (unit/integration/UI) unless a legitimate deterministic live trigger emerges naturally.

## BUILD-20 Product Experience and UX Elevation Decisions
- BUILD-20 is intentionally frontend-first UX elevation over existing capabilities; no new travel-domain behavior is introduced.
- App-level experience should present a coherent journey narrative (plan, expand, decide, explore) while preserving existing planner/workspace semantics.
- Preference intent language must remain explicit (`Must`, `Prefer`, `Avoid`) and deterministic; no AI-generated implication or fabricated ranking signal.
- Recovery messaging should be calm and action-oriented, clearly reinforcing explicit apply/reset behavior and non-destructive defaults.
- Existing E2E IDs and deterministic behavior assertions remain intact; unit tests may be updated to avoid brittle DOM-order assumptions after UX layout refinements.

## BUILD-21 Visual Quality, Responsive Assurance and Release Polish Decisions
- BUILD-21 remains a targeted polish/hardening build and does not expand architecture or domain capabilities.
- Responsive safety should prioritize deterministic, low-risk changes (wrapping, spacing, action density, dialog containment) over redesign.
- Existing local E2E runner semantics and scenario inventory remain the release gate; no weakening of tests is permitted.

## BUILD-22 Visual Confidence and Responsive Validation Hardening Decisions
- BUILD-22 must inspect and justify visual-validation tooling rather than adding screenshot dependencies by default.
- Screenshot/pixel-diff tooling is deferred in BUILD-22 because current repo lacks browser automation baseline and adding it now increases maintenance burden under ₹0 constraints.
- BUILD-22 introduces zero-dependency responsive interaction contract tests as a deterministic visual-confidence layer that complements existing suites.
- Visual/responsive hardening remains frontend-only (`CSS + tests`) and must not change planning/scoring/recovery semantics, API contracts, or persistence contracts.

## BUILD-23 Deterministic Trip Decision Brief Decisions
- Decision Brief is implemented as deterministic product intelligence derived from existing canonical planner and preference-evaluation contracts; no AI/LLM runtime is introduced.
- BUILD-23 does not add a second scoring engine: existing `decision_fit.score` remains the canonical preference-match score when available.
- Decision signaling is explicit and bounded (`BEST_PREFERENCE_MATCH`, `LOWEST_COST`, `FASTEST`, `FEWEST_STOPS`, `BEST_BALANCED_FIT`, `INELIGIBLE`, fallback `TOP_RANKED_ELIGIBLE`).
- Ineligible options are never framed as positive recommendations; hard-constraint eligibility remains absolute.
- Trade-offs are generated only from valid deterministic comparator metrics (cost, duration, stops, score) with stable tie-break behavior.
- Baseline-aware decision context is integrated in Decision Workspace same-type comparison; planner result surfaces show explicit no-baseline state when baseline context is unavailable.
- Existing endpoints and persistence contracts remain unchanged; Decision Brief is derived on render from canonical data and not persisted as stale computed output.

## BUILD-24 Baseline Context Deepening Decisions
- BUILD-24 keeps Decision Brief derivation frontend-local and deterministic; no backend endpoint or schema changes are introduced.
- Baseline comparison is now an explicit state machine in the Decision Brief contract: `NO_BASELINE`, `AVAILABLE`, `UNAVAILABLE`, `INCOMPATIBLE`.
- Baseline provenance is user-visible (`source_label`) and must come from legitimate existing state (saved scenario restore context or current compare selection), never fabricated values.
- Save/restore continuity reuses existing canonical planner recalculation behavior; persisted snapshots remain non-authoritative for current decision metrics.
- Baseline trade-off lines are emitted only when canonical comparable metrics exist; missing metrics degrade gracefully with safe messaging.
- Mixed journey-type safety is unchanged; incompatible baseline journey types remain explicitly blocked in brief status.

## BUILD-25 Release Evidence Closure Decisions
- BUILD-25 is an evidence-closure build: prioritize conclusive execution proof over new product capability.
- Live local E2E remains canonical and must execute through `scripts/run-local-e2e.ps1` with full inventory evidence (`E2E-A*` through `E2E-F08`).
- `E2E-F08` uses deterministic multi-match assertion semantics (`getAllByText(...).length > 0`) to avoid ambiguous single-node selection without weakening behavior checks.
- Backend-unreachable semantics remain strict and unchanged: explicit error, non-zero exit, no false PASS.
- No API contract changes, persistence schema changes, dependency additions, AI runtime additions, or architecture boundary changes are introduced in BUILD-25.

## BUILD-27 World-Class App Shell and Home Experience Decisions

## BUILD-39 Real Data Foundation Decisions
- First real-data domain is weather context (not flights/hotels) based on BUILD-38 viability and customer-value fit under ₹0 constraints.
- Real provider selected: Open-Meteo (no key required for baseline usage in current scope).
- Integration remains additive and isolated: `POST /api/v1/trips/weather-context` -> `WeatherContextService` -> `WeatherProvider`.
- Live weather failures do not break planning; weather context degrades to explicit `DEMO` fallback or `UNAVAILABLE` state.
- Provenance is mandatory in weather responses (`source`, `data_status`, `freshness`, `retrieved_at`, warnings).
- Normal test suites remain deterministic and do not require external provider uptime.
- Existing planning, scoring, decision brief, workspace persistence, and recovery logic remain unchanged.

## BUILD-40 Real Destination Discovery Decisions
- Provider selected for destination search: OpenStreetMap Nominatim (`/search`, `jsonv2`, `addressdetails=1`) with explicit User-Agent and bounded request behavior.
- Destination discovery is additive and isolated behind backend boundaries (`DestinationDiscoveryService`, `DestinationProvider`, `NominatimDestinationProvider`).
- Destination response contract is canonical and provider-agnostic for frontend consumption.
- Deterministic deduplication is by `provider_name + provider_id`; provider relevance order is preserved.
- Planner handoff reuses existing single-trip planner by pre-filling destination input; no second planner or duplicated decision logic is introduced.
- Live destination failures return explicit unavailable states; no fake destination fallback is shown as live data.
- Live destination E2E scenarios are opt-in (`ROAMETRY_RUN_REAL_DESTINATION_E2E=true`) to prevent external-provider flakiness in default validation runs.
- BUILD-27 is a first-impression and shell-quality build; domain planning/scoring/recovery logic remains unchanged.
- Navigation remains single-page and hash-based to preserve existing architecture while improving wayfinding and active-state clarity.
- Home hierarchy is explicit and action-oriented: value proposition -> primary "Plan a trip" CTA -> journey map -> continuation context.
- Recent-decision continuation is powered only by existing local Decision Workspace data; no fabricated trust claims or synthetic analytics are introduced.
- Responsive shell behavior uses dependency-free CSS plus focused interaction-contract tests (`menu` toggle, accessible nav labels, collapse-on-selection).
- No paid assets, no fake imagery claims, no runtime AI dependency, and no API/schema changes are introduced.

## BUILD-28 Trip Intent and Planning Experience Decisions
- BUILD-28 is a planner-experience build: preserve existing backend/domain/persistence contracts while improving frontend intent flow.
- Primary planner action is standardized to `Find my options` to communicate outcome rather than technical submission language.
- MUST/PREFER/AVOID semantics remain unchanged; wording is clarified in plain language without changing deterministic scoring/constraint behavior.
- Single-trip and multi-city planners include concise pre-plan summaries (`Your trip`/`Your journey`) generated only from user-entered and active preference data.
- Loading and error states remain truthful and deterministic: no fabricated provider progress and explicit input-preservation guidance on failures.
- Multi-city route clarity is improved through ordering/date helper guidance, while leg/stay request structure and planning semantics remain unchanged.

## BUILD-29 Results and Discovery Experience Decisions
- BUILD-29 is a results-surface build: no new ranking/scoring engines are introduced and canonical decision metadata remains authoritative.
- Result hierarchy prioritizes recommendation signal, total cost, key travel characteristics, preference fit context, trade-offs, provenance, and action affordances.
- Decision Brief is reframed as a premium narrative capability (`What Roametry recommends`, `Why`, `Trade-off`, `Alternatives`, `Baseline`, `Caveats`) without fabricating certainty.
- Discovery cards (flight/hotel) remain truthful about deterministic demo provenance and avoid implying live inventory when source mode is demo.
- Empty/partial/unavailable states must explain both cause and actionable next changes while preserving existing inputs.
- Comparison semantics remain unchanged; new `Choose` affordances only set recommendation focus and do not mutate canonical ranking logic.

## BUILD-42 Maps and Geographic Experience Decisions
- Map stack is `Leaflet` + `react-leaflet` with OpenStreetMap tile layer (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) and required attribution.
- Map integration remains frontend-only presentation over canonical itinerary data; no provider boundary bypass from frontend to map/geocoder/routing services.
- Geographic signals are deterministic and explainable from available coordinates only: sequence distance, spread, cluster count, and possible backtracking.
- Straight-line connections are labeled as planned sequence only; no driving/walking duration claims are made without routing-provider evidence.
- Missing coordinates and provider-unavailable paths must remain explicit (partial/no-coordinate/unavailable map states), with no fabricated geography fallback.

## BUILD-43 Realistic Flight and Hotel Experience Decisions
- Primary external provider strategy is optional Amadeus Self-Service sandbox integration under explicit credentials and environment flags.
- Flight/hotel source semantics are explicit: `DEMO`, `LIVE`, `SANDBOX`; sandbox must never be labeled as live.
- If sandbox credentials/config are missing and demo fallback is disabled, API returns actionable provider-unavailable states instead of silent demo substitution.
- Search controls are deterministic and data-backed only (no dead filtering controls).
- Existing trip-planning and Decision Brief logic remains authoritative; no second ranking/scoring engine is introduced.

## BUILD-44 World-Class Home/Landing Experience Decisions
- BUILD-44 remains frontend-first and preserves existing API/service/provider boundaries.
- Home is a product entry surface, not marketing-only content; every primary CTA must lead to an existing working flow.
- A compact Home quick-start form hydrates the real single-trip planner to reduce first-action friction without duplicating planner logic.
- Home copy must be truthful about capability limits (planning and decision support, not booking confirmation).
- Data trust messaging on Home stays concise and points users to existing provenance-bearing surfaces instead of fake live indicators.
- Navigation and in-page anchors expose compare, discovery, workspace, and itinerary/map continuity without introducing new routes.

