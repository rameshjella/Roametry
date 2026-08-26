# BUILD-38 Product Reality Audit Report

Date: 2026-08-26

Scope: Evidence-based audit of current Roametry runtime and source to determine real customer value vs demo theater.

---

## 1) Executive Verdict

**Verdict:** Roametry is currently a **highly engineered deterministic planning demo shell**, not yet a genuinely useful real-world travel product. [OBSERVED][VERIFIED IN CODE]

**Release decision:** **GO** (continue), but only with a hard product-value reset starting BUILD-39. [INFERRED]

Why GO (not PAUSE/PIVOT):
- Architecture is clean enough to absorb real providers without rewrite. [VERIFIED IN CODE]
- Core journey and reliability are strong and reproducible. [OBSERVED]
- Value gap is mostly data realism + map/context, not fundamental app infeasibility. [INFERRED]

---

## 2) Current Product Reality

What Roametry is today:
- A deterministic planning and decision UX over **demo providers**, with strong local save/restore/compare and itinerary assembly. [VERIFIED IN CODE]
- Runtime behavior is stable and test-hardened (integration pass, local E2E 24/24 pass). [OBSERVED]
- Data provenance is honest in many places (demo labels/warnings), but customer usefulness is constrained by lack of live data/maps/booking handoff. [OBSERVED][VERIFIED IN CODE]

Critical truth:
- The product can help a user rehearse decision workflows.
- It cannot yet be trusted for real travel decisions requiring live prices/availability/routes/places context. [VERIFIED IN CODE]

---

## 3) What Genuinely Works Today

- End-to-end local journey flow works (discover -> plan -> compare -> decide -> save -> itinerary -> brief). [OBSERVED]
- Deterministic ranking, baseline comparison, and preference/recovery mechanics are coherent and explainable. [VERIFIED IN CODE]
- Local-first workspace persistence and restore recalculation are robust. [VERIFIED IN CODE]
- Recovery guidance is non-destructive and explicit. [VERIFIED IN CODE]
- Error/loading/empty states are broadly implemented across major forms. [OBSERVED][VERIFIED IN CODE]

---

## 4) What Is Mostly Demo Behavior

- Flight/hotel inventories are deterministic synthetic data from demo providers only. [VERIFIED IN CODE]
- Airport/city mappings are small in-code dictionaries (not authoritative world coverage). [VERIFIED IN CODE]
- Itinerary day events include placeholders/unavailable entries rather than real activity or route intelligence. [VERIFIED IN CODE]
- No real-time travel disruptions, map routing, attraction discovery, weather/currency/timezone integration in product flow. [VERIFIED IN CODE]
- Provider settings exist, but registry always returns demo providers. [VERIFIED IN CODE]

---

## 5) Real-Data Provenance Matrix

| Capability | Current source | Real-time? | External provider used at runtime? | User value | Reality |
|---|---|---:|---:|---:|---|
| Destinations (single trip) | User input + small airport/city mapping | No | No | Medium | DEMO/PARTIAL |
| Airports | Hard-coded `_AIRPORTS` / `_AIRPORT_TO_CITY` maps | No | No | Low-Medium | HARD-CODED |
| Flights | `DemoFlightProvider` algorithmic generation | No | No | Medium (workflow only) | DEMO |
| Flight prices | Formula from route/date/travelers | No | No | Low for real travel | SIMULATED |
| Flight duration/stops | Deterministic seeded values | No | No | Low for real travel | SIMULATED |
| Hotels | `DemoHotelProvider` fixtures + fallback generation | No | No | Medium (workflow only) | DEMO |
| Hotel prices | Deterministic rate math + stay length/demand factors | No | No | Low for booking decisions | SIMULATED |
| Hotel availability | Not modeled as real inventory | No | No | Low | UNKNOWN/DEMO |
| Hotel ratings | `demo_rating` fixture field | No | No | Low | DEMO |
| Preferences | User-entered constraints/preferences | N/A | No | High (interaction) | REAL USER INPUT |
| Travel times/distances | Duration from demo segments; no geo routing | No | No | Low | DERIVED/DEMO |
| Route information | String composition from planned legs | No | No | Medium | DERIVED |
| Map information | No map layer/components/providers | No | No | None | MISSING |
| Itinerary locations | Derived from selected option/stays | No | No | Medium | DERIVED/DEMO |
| Attractions/activities | Not integrated; placeholders only | No | No | Very low | MISSING/PLACEHOLDER |
| Weather | Not integrated | No | No | None | MISSING |
| Trip timing | User dates + demo flight times | No | No | Medium | MIXED (REAL INPUT + DEMO) |
| Baseline comparisons | Local saved scenario snapshots + deterministic recompute | No | No | Medium | DERIVED |
| Recommendation signals | Deterministic rule engine | No | No | Medium | DERIVED |
| Decision brief | Render-time derived from canonical payload | No | No | Medium | DERIVED |
| Recovery suggestions | Deterministic bounded relaxations | No | No | Medium | DERIVED |

Evidence notes:
- `app/providers/provider_registry.py` always returns demo providers. [VERIFIED IN CODE]
- Runtime API responses show `source_mode: DEMO` and demo warnings. [OBSERVED]

---

## 6) External API / Free API Audit

### 6.1 Current runtime integration state
- No live travel-data provider currently integrated into runtime planner/discovery paths. [VERIFIED IN CODE]

### 6.2 Quick live probe evidence from BUILD-38
- Open-Meteo request succeeded. [OBSERVED]
- Nominatim request succeeded with User-Agent. [OBSERVED]
- OSRM public route request succeeded. [OBSERVED]
- Frankfurter exchange-rate request succeeded. [OBSERVED]
- Aviationstack endpoint returned `401` without key. [OBSERVED]
- GeoDB (RapidAPI) returned `401` without key. [OBSERVED]
- Amadeus test endpoint was not usable anonymously in probe. [OBSERVED]

### 6.3 Candidate feasibility matrix (₹0 focus)

| Provider/API | Provides | Free status | Key required | Constraints | Fit under current architecture | Classification |
|---|---|---|---|---|---|---|
| Open-Meteo | Weather forecast/current | Free usage model | No | Rate/attribution policy to follow | Easy via new weather provider service | **Genuinely viable free option** |
| Nominatim (OSM) | Geocoding/search | Free public endpoint | No | Strict usage policy; heavy-prod discouraged | Easy-medium (cache + polite usage) | **Free-tier but constrained** |
| OSRM public | Routing ETA/distance | Public demo server | No | Public infra reliability/rate limits | Easy-medium | **Demo-only viable** |
| Frankfurter | FX rates | Free | No | Currency scope and availability | Easy | **Genuinely viable free option** |
| OpenStreetMap tiles (self/public) | Map tiles | Free/open, policy-bound | No | Tile usage policy, attribution, reliability | Medium (frontend map component needed) | **Free-tier but constrained** |
| OurAirports dataset | Airport metadata | Open static dataset | No | Not real-time, maintenance cadence | Easy | **Genuinely viable static baseline** |
| Aviationstack | Flight status/schedules | Limited free tier | Yes | Key, low quota, coverage limits | Medium | **Free-tier but constrained** |
| Amadeus Self-Service | Flight/hotel search APIs | Free test tier | Yes (OAuth) | Quotas, complexity, productization limits | Medium-high | **Free-tier but constrained** |
| GeoDB (RapidAPI) | Places/cities metadata | Free tier | Yes | Low quota, key mgmt | Medium | **Free-tier but constrained** |
| OpenTripMap | Attractions/places | Free tier | Yes | Quotas, attribution | Medium | **Free-tier but constrained** |

Audit call:
- Do not integrate paid-only systems.
- BUILD-39 should prioritize **one map+geo stack + one dynamic data stack** (weather) before flight/hotel live commercial integrations. [INFERRED]

---

## 7) Maps Audit

Current map capability:
- **None** (no map component, no mapping library, no map API clients). [VERIFIED IN CODE]

Minimum useful map capability for MVP:
1. Plot selected route + destination points.
2. Show airport/hotel coordinates and rough distances.
3. Display day-by-day itinerary locations on one map context.

Should BUILD-39 implement map capability?
- **Yes**, as a thin high-value slice: map canvas + plotted selected trip route + stay points + basic distance/time hints where available. [INFERRED]

---

## 8) Real-Time Data Audit

| Data area | State |
|---|---|
| Flight data | **SIMULATED** (deterministic demo provider) |
| Hotel availability/pricing | **SIMULATED** (fixtures/formulas) |
| Weather | **MISSING** |
| Exchange rates | **MISSING** |
| Travel conditions/disruptions | **MISSING** |
| Route/travel time from map engines | **MISSING** |
| Decision/workspace state | **REAL (local user data)** |

Conclusion: meaningful real-time travel intelligence is currently absent. [VERIFIED IN CODE]

---

## 9) Customer Persona Audit

### Persona A: First-time traveler (simple trip)
- Can do: enter trip, get options, compare, save, build itinerary. [OBSERVED]
- Trustworthiness: low for market realities (prices/availability not live). [VERIFIED IN CODE]
- Strongest capability: guided decision workflow and explainability. [OBSERVED]
- Abandon trigger: realizes data is non-bookable demo. [INFERRED]

### Persona B: Comparing options
- Can do: deterministic compare + scenario tweaks + baseline deltas. [OBSERVED]
- Trustworthiness: medium for trade-off logic, low for real-world values. [VERIFIED IN CODE]
- Demo theater risk: polished comparison over synthetic inventory. [INFERRED]

### Persona C: Multi-city planner
- Can do: route legs/stays and get coherent combined options. [OBSERVED]
- Manual burden remains: real transit feasibility and mapping must be done elsewhere. [INFERRED]
- Abandon trigger: no map/routing realism. [INFERRED]

### Persona D: Budget/time/preferences traveler
- Can do: strong constraint model and deterministic recovery suggestions. [OBSERVED]
- Value: good for decision framing, weak for execution confidence. [INFERRED]

### Persona E: Itinerary-first traveler
- Can do: generate timeline + brief from selected option. [OBSERVED]
- Gap: placeholders, limited actionability, no booking handoff. [VERIFIED IN CODE]

---

## 10) UI Reality Audit

Observed strengths:
- Cohesive shell, clear sections, explicit journey framing, consistent card patterns. [OBSERVED]
- Strong state coverage (loading/empty/error/partial). [OBSERVED]

Observed weaknesses:
- Information density remains high for first-time users; many controls before tangible value moment. [OBSERVED]
- No visual geo context (maps), reducing trust and orientation. [OBSERVED]
- “Build trip” output is structurally good but still planning-placeholder heavy. [OBSERVED][VERIFIED IN CODE]

UI score conclusion:
- 4/10 baseline is not disproven; adjusted to **4.5/10** for coherence gains but still demo-feel. [INFERRED]

---

## 11) Feature-Value Matrix (P0-P5)

| Feature | Tier | Rationale |
|---|---|---|
| Trip planning (single trip) | P0 | Core user task exists and is coherent |
| Multi-city planning | P1 | Distinctive planning structure, good boundary design |
| Preferences + hard constraints | P1 | High decision utility when real data exists |
| Recovery suggestions | P2 | Useful support feature, not primary acquisition value |
| Decision brief | P2 | Helpful summarization, currently over deterministic demo data |
| Workspace save/restore | P2 | Good continuity for iterative decisions |
| Scenario comparison | P2 | Helpful but secondary without real data |
| Itinerary/timeline/trip brief | P2/P3 | Good scaffold, limited by placeholder/live-data absence |
| Flight discovery (standalone) | P3 | Useful as sub-tool, but demo-only data |
| Hotel discovery (standalone) | P3 | Same as flights |
| Deterministic ranking complexity | P4 | Engineering-heavy vs current customer value yield |
| Additional demo semantics layering | P4/P5 | Should stop until real data/map value lands |

---

## 12) Engineering Confidence vs Customer Value Gap

| Area | Engineering confidence | Customer value | Gap |
|---|---:|---:|---:|
| Backend/API reliability | 9 | 5 | Medium |
| Local E2E reliability | 9 | 5 | Medium |
| Workspace continuity | 8 | 4 | High |
| Decision Brief sophistication | 8 | 4 | High |
| Recovery diagnostics | 8 | 4 | High |
| Itinerary artifacting | 7 | 4 | High |
| Real travel data integration | 2 | 10 required | **Critical** |
| Maps/geospatial context | 0 | 8 required | **Critical** |
| Real-time context (weather/currency/routing) | 1 | 8 required | **Critical** |

---

## 13) Current Honest Scorecard

- UI: **4.5/10** (polished shell, but still demo-like planning surfaces) [OBSERVED]
- Feature usefulness: **4/10** (many features, limited real-world output quality) [INFERRED]
- Planning usability: **5/10** (flow works; real decision confidence weak) [OBSERVED]
- Decision support: **4.5/10** (good logic, weak live grounding) [VERIFIED IN CODE]
- Workspace usefulness: **3.5/10** (excellent mechanics over synthetic decisions) [INFERRED]
- Itinerary usefulness: **4/10** (structured, but placeholders and no execution handoff) [OBSERVED]
- Mobile usability: **5/10** (responsive tests exist; no full device UX audit) [OBSERVED][UNKNOWN]
- Product coherence: **4.5/10** (journey framing improved; value promise still mismatched) [OBSERVED]
- Data realism: **2/10** (nearly all user-visible travel data is demo/simulated) [VERIFIED IN CODE]
- Real-world usefulness: **3/10** (planning rehearsal, not dependable trip intelligence) [INFERRED]
- Demo readiness: **6/10** (strong deterministic demo path) [OBSERVED]
- Overall MVP viability: **3.8/10** [INFERRED]

---

## 14) Top 10 Product Weaknesses

1. No real flight/hotel provider in runtime.
2. No map/geospatial context.
3. No real-time travel/weather/currency context.
4. Deterministic sophistication outweighs live utility.
5. Limited global airport/destination grounding.
6. Itinerary artifacts rely on placeholders.
7. No booking handoff/export integration beyond print.
8. Customer trust ceiling is low due demo provenance.
9. Strong test pass signals can mask weak product value.
10. Product positioning vs Google/Maps/spreadsheets is not yet compelling.

---

## 15) Top 10 Highest-Value Opportunities

1. Add map + geocoding + route visualization for selected plan.
2. Add weather context for dates/destinations.
3. Add currency conversion context for budgeting.
4. Improve airport/place normalization from static open datasets.
5. Add provenance panel per field (real/demo/derived).
6. Add graceful fallback hierarchy (live -> cached -> demo with explicit badges).
7. Add attraction/place discovery for itinerary enrichment.
8. Add itinerary execution checklist with actionable handoff links.
9. Simplify early UI to a 60-second value path.
10. Rebalance roadmap away from further deterministic micro-layering.

---

## 16) What We Should STOP Building (for now)

- More deterministic scoring/brief/recovery nuance without live data improvements.
- Additional acceptance-matrix expansions as primary build goal.
- Extra workspace complexity before real-data trust uplift.
- Cosmetic-only UI micro-polish disconnected from decision utility.
- New theater-style demo scenarios pretending real-time value.

---

## 17) P0/P1/P2 Roadmap

### P0 (Must build next)
1. **Real provenance-first map context** (route + points + basic distances).
2. **Live weather and currency context** in planning/itinerary brief.
3. **Field-level provenance UI** (REAL / DEMO / DERIVED / UNKNOWN).
4. **Open dataset enrichment** for airports/locations baseline.

### P1 (Should build)
1. Attraction/place discovery (free-tier constrained source).
2. Itinerary execution readiness (booking handoff links + checklist quality).
3. Cache strategy for free APIs with transparent freshness timestamps.

### P2 (Later)
1. Optional richer scenario intelligence refinements.
2. Advanced workspace analytics once real data exists.

---

## 18) One-Wow-Moment Proposal (60 seconds)

**Input:** Origin, destination, dates, budget.

**Flow:**
1. Fetch weather + currency + route map context.
2. Show top options with explicit provenance per metric.
3. Highlight one recommendation and one cheaper/faster alternative.
4. Render day-1/day-N itinerary anchors on map.

**Outcome line shown to user:**
“Here is the most practical trip under your budget, with live weather context and route-aware trade-offs.”

This is currently not achievable in full due missing map/live integrations. [INFERRED]

---

## 19) 3–5 Minute Honest Demo Plan

### What can be shown honestly today
- Full deterministic planning/compare/save/restore/itinerary flow.
- Preference + recovery safety semantics.
- Explicit demo provenance messaging.

### What cannot be claimed
- Live prices/availability.
- Real routing/maps context.
- Real-time travel intelligence.

### What to avoid showing to judges/users as “production truth”
- Any implication that generated prices are market/live.
- Placeholder itinerary details as if sourced from real attractions/providers.

### Hero moment today
- Deterministic decision continuity from planning to saved workspace to itinerary brief.

### Hero moment after P0
- Same continuity **plus** live weather/currency and map context, with provenance-grade trust labels.

---

## 20) ₹0 Feasibility Assessment

Best useful product possible at ₹0:
- Deterministic planner core + free/open geo/weather/currency enrichments + transparent fallbacks.

Feasibility split:
- Technically possible: yes (Open-Meteo, Nominatim/OSM, OSRM, Frankfurter, static airports). [OBSERVED][INFERRED]
- Operationally reliable: moderate; requires caching and graceful degradation. [INFERRED]
- Legally acceptable: possible with strict policy/attribution compliance. [DOCUMENTED/INFERRED]
- Demo viable: high.
- Genuinely useful: achievable with BUILD-39+ if map/live-context P0 ships.

---

## 21) Architecture Assessment

- Current architecture remains healthy: React -> API clients -> FastAPI -> services -> providers. [VERIFIED IN CODE]
- No evidence that architecture blocks real integration.
- Main missing piece is provider implementation strategy and provenance-aware fallback orchestration, not boundary design.

Recommendation: preserve architecture; add providers, caching adapters, and provenance contracts.

---

## 22) Risk Assessment

- **Product trust risk:** users misread deterministic outputs as market truth.
- **API fragility risk:** free endpoints can rate-limit/fail; needs fallback/caching.
- **Demo credibility risk:** judges/users expect map/live context.
- **Scope risk:** continuing feature theater delays value inflection.
- **Compliance risk:** public API usage policies must be obeyed.

---

## 23) Exact BUILD-39 Recommendation

### BUILD-39 — EXACT NEXT BUILD OBJECTIVE

- **Objective:** Deliver the first real-value “context truth layer” (map + weather + currency + provenance panel) on top of existing trip results.
- **Customer problem:** Users cannot trust or contextualize current recommendations for real trips.
- **Exact capability to implement:**
  1. Route/destination map surface for selected option.
  2. Weather snapshot for travel dates/destination(s).
  3. Currency conversion panel for trip totals.
  4. Field-level provenance badge framework (`REAL`, `DEMO`, `DERIVED`, `UNKNOWN`).
- **Why it matters:** Converts Roametry from deterministic planner theater to situationally useful planning assistant.
- **Data/provider requirements:**
  - Geocoding/map: Nominatim + OSM tiles (or equivalent open option).
  - Routing: OSRM public (with explicit fallback and disclaimers).
  - Weather: Open-Meteo.
  - Currency: Frankfurter.
- **Free-resource feasibility:** Feasible under ₹0 with constraints and caching.
- **Files/surfaces likely affected:**
  - `frontend/src/features/tripPlanning/TripPlanningForm.tsx`
  - `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`
  - `frontend/src/features/itineraryBuilder/ItineraryBuilderPanel.tsx`
  - `frontend/src/services/*` (new clients)
  - `app/providers/*` (new provider interfaces/adapters or service-level integration)
  - `app/models/*` (provenance extension)
  - `app/api/v1/trips.py` and related service outputs (additive only)
- **Acceptance criteria:**
  1. Selected option map renders route points/sequence.
  2. Weather + currency shown with source and freshness.
  3. Every major displayed metric has provenance classification.
  4. Failures degrade gracefully to existing deterministic behavior with explicit user messaging.
  5. Existing deterministic tests and E2E pass.
- **Demo scenario:** Plan HYD -> GOI; show recommendation + map + weather context + INR/USD conversion + provenance cards.
- **Measurable customer-value improvement:**
  - Data realism score +2 points minimum.
  - Real-world usefulness +2 points minimum.
  - Demo readiness +1 point minimum.
- **What BUILD-39 must NOT touch:**
  - No architecture rewrite.
  - No paid APIs.
  - No new LLM/AI runtime behavior.
  - No broad workspace/refactor churn.

---

## 24) Exact BUILD-40 Recommendation (High-Level)

- **Objective:** Add practical itinerary actionability using free place/attraction enrichment and booking handoff scaffolding.
- **Customer problem:** Users still must manually bridge from recommendations to executable daily plan.
- **Capability:** place discovery per day/location, “next action” booking checklist, export/share artifact upgrade.
- **Provider direction:** free-tier places source + optional static POI fallback.
- **Success signal:** itinerary usefulness moves from 4/10 to 6+/10 with clearly actionable daily outputs.
- **Must not touch:** no paid integrations, no broad domain rewrite.

---

## 25) Recommended Product Direction Through Next Builds

- BUILD-39: context truth layer (map/weather/currency/provenance).
- BUILD-40: itinerary actionability + place enrichment + handoff.
- BUILD-41+: selective live travel-provider experiments only if reliability/legal fit under ₹0 is acceptable.

---

## 26) Final GO / PAUSE / PIVOT Decision

**Decision: GO**

Reasoning:
- Continue development is justified **only** if roadmap immediately shifts from deterministic sophistication to real contextual value.
- Current foundation is strong enough; value gap is addressable without rebuild.
- Any continuation of feature-theater direction should be rejected in future builds.

---

## Final Required Scorecard

| Dimension | Current Score | Evidence | Target |
|---|---:|---|---:|
| UI | 4.5/10 | Cohesive shell and clear states, but no map context and demo-like density | 8+/10 |
| Feature usefulness | 4/10 | Many capabilities rely on simulated travel data | 8+/10 |
| Planning usability | 5/10 | End-to-end flow works; trust/actionability remain limited | 8+/10 |
| Decision support | 4.5/10 | Deterministic explainability is strong but not live-grounded | 8+/10 |
| Workspace usefulness | 3.5/10 | Strong mechanics over low-realism scenarios | 7+/10 |
| Itinerary usefulness | 4/10 | Structured output with placeholders and no booking handoff | 8+/10 |
| Mobile usability | 5/10 | Responsive contract tests present; no full device usability proof | 8+/10 |
| Product coherence | 4.5/10 | Journey framing improved; customer value proposition still weak | 8+/10 |
| Data realism | 2/10 | Runtime source mode is DEMO across core travel data | 8+/10 |
| Real-world usefulness | 3/10 | Useful for rehearsal, weak for real travel decisions | 8+/10 |
| Demo readiness | 6/10 | Deterministic 24/24 local E2E flow is stable | 9/10 |
| Overall MVP viability | 3.8/10 | Engineering quality is high, product-value realism is low | 8+/10 |

---

## BUILD-39 — Exact Next Build Objective (Required Input)

**Objective:** Implement Roametry Context Truth Layer (Map + Weather + Currency + Provenance).

**Customer problem:** “I can compare options, but I cannot trust or situate them in real travel context.”

**Exact capability to implement:**
1. Selected option map with route/destination/stay markers.
2. Weather snapshot for each destination/date block.
3. Currency context panel (INR base + selected conversion).
4. Provenance badges per displayed metric.

**Why it matters:** First visible leap from demo-shell to practical planning aid.

**Data/provider requirements:**
- Geocoding/Map: Nominatim + OSM tiles.
- Routing: OSRM.
- Weather: Open-Meteo.
- Currency: Frankfurter.

**Free-resource feasibility:** Yes under ₹0 with request throttling, caching, and fallback messaging.

**Files/surfaces likely affected:**
- `frontend/src/features/tripPlanning/TripPlanningForm.tsx`
- `frontend/src/features/multiCityPlanning/MultiCityPlanningForm.tsx`
- `frontend/src/features/itineraryBuilder/ItineraryBuilderPanel.tsx`
- `frontend/src/services/config.ts`
- `frontend/src/services/*` (new map/weather/currency clients)
- `app/application/*` (context aggregation service)
- `app/models/*` (context/provenance models)
- `app/api/v1/trips.py`

**Acceptance criteria:**
- Map renders for selected single and multi-city options.
- Weather and currency data render with source + freshness metadata.
- Provenance badge appears on all key cost/time/recommendation fields.
- If external API unavailable, user sees explicit fallback and current behavior remains intact.
- Existing tests continue passing; new focused tests added for provenance and fallback.

**Demo scenario:** HYD -> GOI (single trip) and HYD -> DEL -> GOI (multi-city), show map + weather + currency + provenance.

**Measurable customer-value improvement:**
- Data realism: +2
- Real-world usefulness: +2
- Product coherence: +1

**What BUILD-39 must NOT touch:**
- No paid provider integration.
- No architecture rewrite.
- No additional deterministic scoring engines.
- No broad UI redesign unrelated to context layer.

### BUILD-40 (high-level)
- Focus: itinerary execution usefulness (attraction/place enrichment + actionable handoff checklist + export clarity) while preserving BUILD-39 context layer and architectural boundaries.

