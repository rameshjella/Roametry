# Implementation Plan

## Build Sequence
1. BUILD-01 Foundation, governance, runnable shell.
2. BUILD-02 Frontend architecture decision gate and API boundary lock.
3. BUILD-03 React foundation and first end-to-end planning-preview vertical slice.
4. BUILD-04 First domain capability slice (flight discovery + provider abstraction + deterministic canonical contract).
5. BUILD-05 Second domain capability slice (hotel discovery + provider abstraction + deterministic canonical contract).
6. BUILD-06 First cross-domain aggregation slice with explainability scaffolding.

## Dependencies Between Builds
- BUILD-02 depends on BUILD-01 structure, config, and test conventions.
- BUILD-03 depends on BUILD-02 architecture lock (React + FastAPI boundary).
- BUILD-04 depends on BUILD-03 validated vertical-slice foundations.
- BUILD-05 depends on BUILD-04 initial domain/provider contract patterns.
- Later builds depend on passed quality gates from previous builds.

## Quality Gates Per Build
- Runnable application state maintained.
- Acceptance criteria evaluated and documented.
- Automated tests added and passing.
- Documentation and ledger updated.
- Architecture boundaries remain explicit and uncoupled.
- Vertical slices must demonstrate user-to-API-to-application roundtrip behavior.
