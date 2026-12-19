# Editor Core Agent Instructions

This repository contains headless shared infrastructure for Moritz Brantner editor packages.

## Interactive examples and workbenches

- The core package remains headless; do not move product layout or visual styling into editor-core merely to satisfy an example.
- Interactive examples, Storybook stories, and workbenches apply the current shared `ui` conventions from `moritzbrantner/coding-agent-conventions`, especially `PRINCIPLE-009`, `UI-008`, `UI-012`, and `UI-013`.
- Put reusable interaction state machines at the narrowest editor-core seam that genuinely owns them. Consumers may compose those interactions but must not create a competing owner for the same gesture.
- Use examples to demonstrate direct manipulation through the public editor seams; inspectors and forms should supplement that interaction rather than become a second implementation of it.

## Domain authority

- `README.md` describes the public package; `CONTEXT.md` defines Editor Core runtime, operation, command, persistence, and autosave vocabulary.
- Read relevant accepted `docs/adr/` decisions before changing architectural or public boundaries.
- Keep `CONTEXT.md`: `.harness/` cites it for INV-001/INV-002. Moving it requires a separately validated harness update.

<!-- prettier-ignore-start -->
<!-- verification-harness:start -->
## Verification harness
Run `scripts/verification_harness.py audit` before changing verification surfaces.
Early selection is advisory; `full` remains the handoff gate. See `.harness/README.md`.
<!-- verification-harness:end -->
<!-- prettier-ignore-end -->

## Design for reuse from the start

Build reusable solutions by default, even when the request names only one example. Before implementing, identify the underlying problem and a materially different next use case. Design the first implementation so both use the same entry point, core logic and validation. Reuse existing tools and contracts. Keep case-specific choices in data, configuration or small, replaceable strategies. Adding a related case should not require copying the workflow or rebuilding its foundations.

Exercise the shared path on both cases where feasible, document how to extend it and state any unverified limits. Avoid speculative frameworks. Only deliver a one-off, proof of concept or minimal prototype when the owner explicitly requests that scope.
