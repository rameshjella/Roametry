# UX Principles

## Product UX Objective
Deliver a premium travel-planning experience centered on clarity, confidence, and speed.

## Core Principles
- Simplicity: reduce cognitive load and avoid clutter.
- Clarity: strong hierarchy and explicit labels.
- Explainability: show why recommendations are made.
- Comparison-first planning: present flight + stay trade-offs in one coherent option card.
- Decision cockpit behavior: support selection, deep comparison, and reversible scenario experimentation.
- Consistency: reusable design patterns and language.
- Responsive design: graceful behavior across viewport sizes.
- Accessibility: readable contrast, keyboard-friendly interactions, clear semantics.

## Required UI States
- Loading
- Success
- Partial success
- Empty
- Validation error
- API error

## BUILD-07 UX Guardrails
- Maximum 3 compare selections with clear selected state.
- What-if controls must be explicit user inputs and fully reversible.
- Original vs adjusted outcomes must be visible together with deterministic change explanations.

## BUILD-08 UX Guardrails
- Decision Workspace should communicate saved decision context within seconds.
- Save/restore/update/delete actions must be explicit and safe.
- Modified state must be clearly distinguished from the original saved scenario.
- Saved-scenario comparison should highlight meaningful trade-offs without spreadsheet clutter.

## BUILD-09 UX Guardrails
- Workspace controls (search/filter/group/sort) must be discoverable and low-friction.
- Baseline selection must make comparison semantics obvious.
- No-match states must guide recovery (clear filters/search) without dead ends.

## BUILD-10 UX Guardrails
- Decision controls should follow discover -> compare -> understand -> decide without extra navigation.
- Quick preset intent must be explicit and explainable in plain language.
- Baseline identity should remain obvious on desktop and mobile, including after re-render.
- Decision summary should be compact, scannable, and free from dashboard clutter.
- Comparison cards should stack cleanly on narrow screens with no horizontal overflow.

## BUILD-11 UX Guardrails
- Journey builder must feel like one coherent flow, not repeated single-destination forms.
- Add/remove/edit stop interactions must be explicit, keyboard-operable, and reversible.
- Multi-city states must be clear: loading, success, partial, empty, validation error, API error.
- Results should surface route sequence and total cost first, with leg/stay details as progressive disclosure.
- Mobile layout must stack legs/stays and prevent horizontal overflow in core workflows.

## BUILD-12 UX Guardrails
- Saved decision cards must clearly identify planning type (Single Trip vs Multi-City).
- Restore actions must make recalculation explicit so users do not confuse restored context with stale results.
- Comparison controls must avoid misleading mixed-type comparisons and provide clear feedback when blocked.
- Save/update/discard behavior should remain explicit and reversible for both single and multi-city flows.

## BUILD-16 UX Guardrails
- Recovery cards must keep existing calm card layout while improving affected-scope clarity.
- Scope text should be compact and specific when canonical diagnostics support precision (for example, `Leg 2`, `Stay 2 - Goa`).
- Diagnostic value lines (current vs required) must remain readable without relying on color.
- Apply/reset controls remain explicit, keyboard-operable, and visually stable on narrow layouts.

## BUILD-17 UX Guardrails
- Quality-gate E2E scenarios should assert visible customer-facing state transitions rather than internal implementation details.
- Test selectors should remain accessibility-first (roles/labels/headings) and avoid brittle DOM-path coupling.
- Local demo path must remain coherent across planning, comparison, workspace continuity, preferences, and recovery.

## BUILD-20 UX Guardrails
- The app entry should orient users in seconds with a clear journey narrative and obvious start points.
- Each major surface should expose one clear next action before secondary controls.
- Visual hierarchy should separate primary decision signals from supporting detail to reduce cognitive load.
- Must/Prefer/Avoid intent must remain explicit and understandable without technical explanation.
- Recovery states should communicate options and user control, not failure panic.
- Workspace and comparison should remain scan-first: route, cost, fit, baseline, and trade-offs should be easy to locate.

## BUILD-22 UX Guardrails
- Visual confidence improvements must prioritize trustworthy behavior over decorative complexity.
- Responsive validation should include representative desktop/tablet/mobile action reachability checks for decision-critical flows.
- Long labels and dense metadata must not hide or block `Restore`, `Compare`, `Rename`, or `Delete` actions.
- Dialog interactions should remain contained and operable on short-height viewports (no accidental scroll traps).
- If pixel/screenshot tooling is not justified, validation limitations must be documented explicitly rather than hidden.

## BUILD-42 UX Guardrails
- Map is a planning aid, not decoration: users must understand day structure, stop grouping, and geographic trade-offs.
- Map and itinerary selections must stay synchronized; controls must not drift into separate state models.
- Day filtering must be compact and mobile-safe (`All`, `Day N`) without creating long control stacks.
- Geographic claims must remain truthful: planned sequence and spread are acceptable; turn-by-turn route or travel-time claims require real routing data.
- Every key geographic signal should remain understandable in text for accessibility, not map-only visuals.

## BUILD-43 UX Guardrails
- Flight/hotel result cards should answer identity, timing, route/location, cost, and source in a fast scan.
- Source labels must distinguish `Live`, `Sandbox/Test`, and `Demo` modes explicitly and consistently.
- Search-result controls (sort/filter) must be deterministic and visibly effective; no dead toggles.
- Unavailable/no-result states must be actionable, with plain-language next steps.
- Loading states should describe meaningful progress (searching/normalizing) rather than spinner-only feedback.

## BUILD-44 UX Guardrails
- Home must explain product purpose within seconds and offer a real first action without forcing users through dense card browsing.
- Home CTAs must launch real flows (planner, discovery, workspace, itinerary path); no decorative or dead-end buttons.
- Product claims on Home must stay truthful and capability-aligned (no fake live badges, ratings, or booking claims).
- Data-trust messaging should be concise on Home and reinforced by provenance badges in downstream feature surfaces.
- Mobile Home layout must keep primary action controls reachable with no horizontal overflow.

## Guardrail
Final product UI must not look like an uncustomized framework default.
