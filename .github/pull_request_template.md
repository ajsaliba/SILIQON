## What
<!-- One or two sentences: what this PR changes. Title format: type(scope): summary, e.g. feat(sim): PS/2 keyboard -->

## Why
<!-- The reason: issue ("Closes #12"), decision (docs/knowledge/implementation-decisions.md Dxx), or a bug you hit. -->

## How it was tested
<!-- Commands and results: npm test counts, the page or board part you clicked, screenshots before → after. -->

## Checklist
- [ ] `npm run typecheck` and `npm test` pass locally
- [ ] A changed Verilog design has its TypeScript model updated in the same PR (`client/src/sim/designs/`)
- [ ] `docs/how-<area>-works.md` updated if behaviour changed · decision row added for a design choice
- [ ] A version bump has its notes file in `docs/releases/`
