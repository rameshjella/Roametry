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
- Agent-oriented internal system coordinated by an orchestrator.
- Demo-ready flow with mock booking in later builds.

## Current Capability (BUILD-04 and BUILD-05)
- Flight discovery vertical slice is live in demo mode with deterministic, offline-safe provider behavior.
- Flight options are normalized into a Roametry canonical contract before reaching the UI.
- Source provenance is explicit (`DEMO` vs `LIVE`), with truthful customer-facing demo labels.
- Hotel discovery vertical slice is live in demo mode with deterministic, offline-safe provider behavior.
- Hotel options expose nightly and total-stay pricing with explainable fit hints.
- Flight and Hotel remain domain-independent and provider-abstracted for future live adapters.

