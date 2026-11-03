# Project knowledge — start here

The knowledge base: which file does what, which assumptions the simulator makes, and why the code is built the way it is.

| File | Holds |
|---|---|
| this file | the module map and how the modules depend on each other |
| [`implementation-decisions.md`](implementation-decisions.md) | every design decision (D1–D15): what, why, alternatives, status |
| [`assumptions.md`](assumptions.md) | every modelling assumption and fact, with its source |

## Module map

| Module | Files | Depends on | Used by |
|---|---|---|---|
| **Pin data** | `server/data/pin_assignments.csv`, `server/src/pins.ts` | — | API, pin explorer, ball map, Inspector |
| **Board and device facts** | `server/src/board.ts`, `server/src/fpga.ts` | pins (bank summary) | API → `/fpga`, home page stats |
| **Designs** | `designs/<id>/`, `server/src/designs.ts`, `server/src/load.ts` | — | API → Verilog viewer, test-design page; bundled into the Worker |
| **API** | `server/src/api.ts` | pins, facts, designs | Express (`server/src/index.ts`), Worker (`server/worker/index.ts`) |
| **Simulation core** | `client/src/sim/simulator.ts`, `types.ts`, `useSimulator.ts` | design models, peripherals | board UI, simulator page, home page |
| **Design models** | `client/src/sim/designs/` | `types.ts`, peripherals, `sevenSegment.ts`; the Verilog via `?raw` (fallback source) | simulation core |
| **Peripherals** | `client/src/sim/hd44780.ts`, `font5x8.ts`, `vga.ts`, `sevenSegment.ts` | — | design models, board UI, VGA monitor |
| **Board UI** | `client/src/components/board/`, `client/src/components/sim/` | simulation core, `data/components.ts`, API (pins, design source) | simulator page, home page |
| **Documentation** | `client/src/data/docs.tsx`, `client/src/components/docs/`, `client/src/components/fpga/` | API (pins, FPGA), `BoardCrop` | docs page, FPGA page |
| **Site shell** | `client/src/App.tsx`, `pages/`, `components/layout/`, `components/ui/`, `index.css` | everything above | the browser |
| **Edge** | `server/wrangler.jsonc`, `server/worker/`, `server/scripts/bundle-data.ts`, `client/public/_headers` | API, built site | Cloudflare |
| **Container** | `docker/siliqon.Dockerfile`, `compose.yaml`, `.dockerignore` | built site + API | GitHub Packages, any container host |
| **Automation** | `.github/`, `scripts/ci_pr_*.mjs` | everything | GitHub Actions |

## Module dependency graph

```text
pin_assignments.csv ─► pins.ts ─┐
board.ts · fpga.ts ─────────────┼─► api.ts ─┬─► index.ts (Express) ─► client/dist + /api
designs/ ─► designs.ts/load.ts ─┘           └─► worker/index.ts ◄─ bundle-data.ts (data.json)

designs/*.v ──(?raw fallback)──► sim/designs/siliqonTest.ts ─► simulator.ts ─► useSimulator ─► board/ · sim/ · pages/
                                  ▲ hd44780 · vga · font5x8 · sevenSegment
```
