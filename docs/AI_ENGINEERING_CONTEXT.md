# AI Engineering Context

## Purpose
Compact engineering memory for future AI coding agents working on Roametry.

## Architecture Lock (BUILD-02)
- Final customer frontend target: React (TypeScript).
- Backend application boundary: Python FastAPI API-first contracts.
- Domain layers must remain independent of frontend frameworks.
- Streamlit is no longer the target production frontend.

## BUILD-03 Lock
- First real vertical slice implemented with `POST /api/v1/planning/preview`.
- Route handler delegates to application service (`PlanningPreviewService`).
- Deterministic validation/normalization only; no travel provider integration.
- Error payload contract must remain consistent (`error.type`, `error.message`, `error.details`).

## BUILD-04 Lock
- First travel-domain capability is flight discovery (`POST /api/v1/flights/search`).
- Application service (`FlightSearchService`) validates and normalizes provider results.
- Provider boundary (`FlightProvider`) is active; default implementation is deterministic `DemoFlightProvider`.
- Canonical response includes explicit source metadata and demo transparency.
- BUILD-03 planning preview remains supported and must not regress.

## BUILD-05 Lock
- Second travel-domain capability is hotel discovery (`POST /api/v1/hotels/search`).
- Application service (`HotelSearchService`) validates stay input and normalizes provider results.
- Provider boundary (`HotelProvider`) is active; default implementation is deterministic `DemoHotelProvider`.
- Canonical response includes nightly/total stay pricing, deterministic fit hints, and source metadata.
- Hotel domain remains independent from flight domain; no aggregation/coordinator in BUILD-05.
- BUILD-03 planning preview and BUILD-04 flight discovery remain supported and must not regress.

## Global Working Rules
1. Inspect before implementing.
2. Preserve working functionality.
3. Never perform unrelated refactoring.
4. Never silently modify out-of-scope modules.
5. Never hardcode secrets.
6. Never fabricate live travel data.
7. Always distinguish live/cached/demo/estimated data.
8. Prefer deterministic logic for business-critical calculations.
9. Keep UI separate from business logic.
10. Keep providers behind interfaces.
11. Prefer free resources.
12. Demo mode must not depend on paid services.
13. Add meaningful tests with each behavior change.
14. Validate acceptance criteria before completion.
15. Report blockers instead of guessing.
16. Minimize unnecessary dependencies.
17. Keep architecture modular.
18. Maintain backward compatibility where applicable.
19. Do not claim unimplemented functionality.
20. Leave the repo runnable after each build when reasonable.

## Scope-Control Rules
- Implement only the active build scope.
- Defer non-required architecture depth.
- Avoid speculative abstractions.
- Do not implement travel-domain logic before its build.
- Do not create speculative agents/providers before corresponding builds.

## API Boundary Rules
- UI calls backend only through explicit application endpoints.
- Application services shield coordinator/agents/providers from UI concerns.
- Agents/providers/intelligence must not import frontend runtime packages.
- Frontend fetch calls should go through a small API client abstraction.

## Testing Rules
- Add tests that validate behavior, not line count.
- Keep unit/integration/ui separation clear.
- Run tests before declaring build completion.
- Include one practical end-to-end validation path for each vertical slice.

## Cost and Data Rules
- Prefer zero-budget resources first.
- Never require paid providers for demo/foundation mode.
- No fake real-time/live provider claims.
