# Roametry Product Baseline

## Mission
Roametry helps travelers move from constraints and preferences to an explainable, personalized, and adaptable complete-trip plan.

## Target Experience
- A premium web experience with clarity, trust, and speed.
- Transparent recommendations instead of opaque outputs.
- Adaptable plans that support scenario changes.

## Key Differentiators
- Explainable recommendation decisions.
- Deterministic-first travel intelligence for critical calculations.
- Provider abstraction with free-provider-first and demo fallback.

## High-Level Scope
- Python application with modular monolith architecture.
- Cross-domain planning owned by application orchestration.
- Demo-ready flow with offline-capable deterministic providers.

## Current Capability (BUILD-44)
- Home now operates as a product front door with direct entry into planning, destination discovery, comparison, workspace continuity, and itinerary-map flow.
- Home includes a concise quick-start form that transfers user input into the real single-trip planner.
- Navigation now exposes `Compare` and `Itinerary` as first-class entry points in the existing single-page journey.
- Home copy now explicitly sets trust expectations: Roametry supports planning/decision workflows and does not claim booking confirmation.
- Existing feature surfaces continue to carry explicit source/provenance labels for destination, flight, hotel, and itinerary contexts.

## Current Capability (BUILD-43)
- Flight and hotel discovery now support explicit provider-mode distinctions: `DEMO`, `LIVE`, and `SANDBOX`.
- Optional Amadeus Self-Service sandbox integration is available for both flight and hotel search under ₹0 developer credentials.
- Flight/hotel unavailable states are now explicit and actionable when provider credentials are missing or invalid.
- Flight search includes deterministic sorting/filtering controls (price, duration, stops, departure time, optional max INR cap).
- Hotel search includes deterministic sorting/filtering controls (price, rating, closest, best-value ratio, optional max INR cap).
- Real/sandbox retrieval time is surfaced in provenance badges where available.
- Existing trip-planning and decision flows remain canonical and continue to consume normalized flight/hotel contracts.

## Current Capability (BUILD-42)
- Itinerary Builder now includes an OpenStreetMap-compliant geographic map surface with day-level filtering.
- Mapped stops are derived from canonical itinerary coordinates only; no fabricated marker coordinates are introduced.
- Map and itinerary are synchronized through shared state (select stop, focus stop, and day filter alignment).
- Geographic trade-off signals are deterministic and explicit: sequence distance, spread, cluster count, and possible backtracking.
- Decision Brief can include additional geographic trade-off lines derived from itinerary geography analysis.
- When coordinates are missing or provider data is unavailable, the UI shows explicit unavailable/partial messages.

## Current Capability (BUILD-40)
- Destination Discovery now provides a real customer-facing discovery entry point in the Explore journey.
- Destination search uses a real provider path (`POST /api/v1/destinations/search` -> Nominatim) with normalized results.
- Destination records surface truthful fields only: name, locality/region/country where available, coordinates, type, and source metadata.
- Discovery preserves provenance/freshness metadata and explicit unavailable/no-result behavior.
- Selecting `Plan this destination` now hands off to the existing single-trip planner by pre-populating destination.
- Existing decision support, recovery, workspace, save/restore, and itinerary capabilities remain unchanged.
- No paid API/service or AI runtime dependency was introduced.

## Current Capability (BUILD-39)
- Existing deterministic single-trip and multi-city planning journeys remain unchanged and stable.
- New additive weather context endpoint (`POST /api/v1/trips/weather-context`) provides destination/date weather context for planning.
- Real provider path now exists for one domain: Open-Meteo weather data under explicit configuration.
- Fallback behavior is explicit and truthful: `LIVE` weather, `DEMO` fallback weather, or `UNAVAILABLE` states.
- Weather context includes source/provenance metadata (`source`, `data_status`, `freshness`, `retrieved_at`).
- Trip Planning UI now surfaces weather loading, unavailable, error, and retry states when real-data mode is enabled.
- No paid services or AI runtime dependencies were introduced.

## Current Capability (BUILD-24)
- Trip Planning is now the primary customer workflow: one trip request drives flight + hotel discovery.
- Cross-domain composition is implemented as `TripPlanningService` at the application boundary.
- Canonical trip contracts (`TripPlanningRequest`, `TripPlanningResponse`, `TripOption`) expose deterministic compare-ready output.
- Combined pricing is explicit (`flight_total`, `hotel_total`, `estimated_trip_total`) and marked as estimated.
- Deterministic fit labels and explanations are attached to each TripOption.
- Deep comparison supports selectable options and side-by-side trade-off analysis.
- Deterministic what-if controls allow scenario changes for travelers, rooms, budget, and priority.
- Original-vs-adjusted responses include ranking/price/fit deltas with rule-based "what changed" explanations.
- Decision Workspace lets users save decision contexts, restore later, rename/delete safely, and compare saved scenarios.
- Saved scenarios remain local-first and offline-capable with reproducible recalculation behavior.
- Decision Workspace now supports search, grouping, filtering, sorting, and baseline-aware comparison to accelerate decision clarity.
- Compact deterministic difference indicators make trade-offs easier to scan.
- Decision Accelerator presets help users quickly evaluate selected scenarios under clear priorities.
- Baseline choice persists across the browser session through an abstraction-backed local mechanism.
- Decision summary strip highlights cheapest, best-balance, comfort-leading, baseline, and major trade-off in seconds.
- What-changed language is baseline-relative, deterministic, and safe for missing/zero-denominator data.
- Partial-result behavior is explicit when one domain is unavailable; no fabricated complete trips.
- Provenance remains truthful and demo mode remains clearly visible.
- Flight and Hotel domains remain independent and provider-abstracted.
- Multi-City Journey Planner supports ordered legs and destination stays in one coherent journey request.
- Multi-city validation checks continuity, dates, and stay compatibility before unnecessary provider calls.
- Multi-city composition is bounded and deterministic (no unbounded cartesian explosion).
- Multi-city pricing is transparently additive across all legs and stays.
- Multi-city result cards expose route sequence, totals, deterministic explanations, and demo provenance.
- Saved decisions now support explicit planning type and include multi-city continuity through restore + deterministic recalculation.
- Existing single-trip saved decisions continue to work through backward-compatible read migration.
- Decision continuity remains local-first and compact, without persisting large provider result payloads.
- Constraint recovery remains explicit and non-destructive until user apply.
- Recovery suggestions now include deterministic structured diagnostics with truthful affected scope.
- Multi-city recovery diagnostics can identify specific affected legs/stays when canonical data supports that precision.
- Local live E2E execution is now available through a repeatable gated command path with backend health verification.
- Local E2E coverage is now scenario-based and traceable, with stable test IDs tied to customer journeys.
- Product demo readiness is strengthened by explicit live validation of planning, comparison, workspace continuity, preferences, and recovery flows.
- Live local E2E now includes mixed journey-type comparison protection in the unified Decision Workspace.
- Same-type comparison recovery from a mixed invalid selection is verified in the live local path.
- Unsupported recovery pinpoint fallback remains explicit and safe through layered deterministic validation (unit/integration/UI), without fabricated live demo behavior.
- Local E2E backend-unreachable behavior now reports concise failure messaging with non-zero exit semantics suitable for repeatable demo gating.
- Entry experience now includes an explicit journey map that frames the core product flow from planning to decision.
- Major planner/workspace surfaces now present clearer context cues and next-step guidance for faster demo storytelling.
- Must/Prefer/Avoid intent is reinforced with plain-language semantics at the preference panel level.
- Decision Workspace guidance is more action-oriented, emphasizing compare readiness and baseline-driven decision flow.
- BUILD-23 adds a deterministic Trip Decision Brief surface for single-trip and multi-city planning results.
- Decision Brief highlights a primary signal, why-it-fits reasons, trade-offs, baseline context state, and alternative deterministic signals.
- Decision Brief never fabricates unsupported conclusions; ineligible outcomes are explicitly labeled and no-baseline states are shown safely.
- Decision Workspace comparison now includes a saved-scenario decision brief for faster final-choice confidence.
- BUILD-24 deepens Decision Brief baseline continuity across planner and restore paths using legitimate saved-scenario/compare context.
- Baseline provenance is now explicit in the brief so users can see where baseline context came from.
- Baseline comparison states now distinguish `AVAILABLE`, `NO_BASELINE`, `UNAVAILABLE`, and `INCOMPATIBLE` without guessing or fabricated deltas.
