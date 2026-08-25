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

## Current Capability (BUILD-09)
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
- Partial-result behavior is explicit when one domain is unavailable; no fabricated complete trips.
- Provenance remains truthful and demo mode remains clearly visible.
- Flight and Hotel domains remain independent and provider-abstracted.
