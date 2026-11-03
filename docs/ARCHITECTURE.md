# 🏗️ Architecture: how the code is built, layer by layer

> One file for the whole structure: what runs where, in which language, with which libraries and versions, and how the
> pieces talk. Details per area are in the `how-*-works.md` files ([`README.md`](README.md)). Updated 2026-11-02
> (`site-v0.2.0`, `verilog-v0.1.0`).

## 1. The big picture

```text
                    ┌──────────────────────────── browser ────────────────────────────┐
                    │  React site (client/)                                            │
                    │   pages · documentation · pin explorer · FPGA page              │
                    │   board simulator: Simulator ── DesignInstance ── TS model      │
                    │                      │ LCD (HD44780) · VGA · 7-seg · IR         │
                    └──────────────┬──────────────────────────────────────────────────┘
                                   │ fetch /api/*  (JSON, GET only)
            ┌──────────────────────┴───────────────────────┐
            │                                              │
   Cloudflare (production)                        Node (local · container)
   static assets: client/dist                     Express 5: server/src/index.ts
   Worker: server/worker/index.ts                  serves client/dist + /api
   data bundled at build time                      data read from disk
            └──────────────┬───────────────────────────────┘
                           │ both call
                  handleApi(data, method, url) — server/src/api.ts
                           │
     server/data/pin_assignments.csv (System CD) · designs/<id>/design.json + *.v · board.ts · fpga.ts
```

Three things to remember:

1. **The simulator runs in the browser**, on TypeScript models of the Verilog designs; the server only serves reference
   data and sources.
2. **One API function, two hosts.** Express and the Cloudflare Worker both answer through `handleApi`, so local,
   container and production behave the same (D9).
3. **The Verilog and its TypeScript model are a pair.** CI blocks a change to one without the other.

## 2. Languages, libraries and versions

| Layer | Language | Libraries (version) | Why this choice |
|---|---|---|---|
| Site | TypeScript 7.0.2, TSX | React 19.3.1, React DOM 19.3.1, React Router 7.18.5, lucide-react 1.66.0 | component UI, client-side routes, one icon set |
| Styling | CSS | Tailwind CSS 4.3.3 (`@tailwindcss/vite` 4.3.3) | tokens in `@theme`, a few shared utilities |
| Build | — | Vite 8.3.5, `@vitejs/plugin-react` 6.2.1 | fast dev server with an `/api` proxy, `?raw` imports of the Verilog |
| Simulator | TypeScript | none (plain classes) + Vitest 5.1.0 for tests | no dependency in the hot loop |
| API | TypeScript (Node ≥ 22, ES modules) | Express 5.3.0, tsx 4.23.15 (dev runner, tests with `node:test`) | small, one handler |
| Edge | TypeScript | Wrangler 4.152.0, `@cloudflare/workers-types` 5.20261022.1 | Workers with static assets |
| Designs | Verilog-2001 | — (Quartus Prime for a real board) | the DE2-115's toolchain |
| Container | Dockerfile | `node:26-alpine` (bumped by Dependabot; the `0.2.0` image uses `node:22-alpine`) | small, non-root |
| CI | YAML, Node scripts (`.mjs`, standard library) | GitHub Actions | runs everything above |
| Hero video | Python 3 | Pillow, NumPy, imageio-ffmpeg (H.264) | `client/scripts/render_hero.py` only; not needed to run the site |
| Fonts | — | Manrope (all text), JetBrains Mono (code listings), Google Fonts | one typeface for text (D5) |

Monorepo with npm workspaces (`client`, `server`) and one `package-lock.json`. Versions are bumped on purpose
([`releases/README.md`](releases/README.md#software-versions-in-each-release)).

## 3. Layer by layer

### L0 · Data
`server/data/pin_assignments.csv` (525 assigned pins, Terasic's System CD, never edited) · `server/src/board.ts` and
`fpga.ts` (facts from the DE2-115 User Manual and the Cyclone IV Device Handbook) · `designs/` (Verilog + manifests) ·
`client/src/data/` (documentation text, the board's component catalogue) · `client/public/board/de2-115-top.jpg`.

### L1 · API (`server/`)
`handleApi` over `{ pins, designs }`; Express and the Worker are thin adapters. [`how-api-works.md`](how-api-works.md).

### L2 · Simulation core (`client/src/sim/`)
`Simulator` (power, configuration, SW19, clock loop, IR, events) → `DesignInstance.step(inputs, cycles, io)` → peripherals
(`Hd44780`, `VgaFramebuffer`). No React. [`how-simulator-works.md`](how-simulator-works.md).

### L3 · Designs (`designs/` + `client/src/sim/designs/`)
Verilog for the board, and the cycle-level TypeScript model the simulator runs. [`how-designs-work.md`](how-designs-work.md).

### L4 · Board UI (`client/src/components/board/`, `sim/`)
The photo with SVG overlays at measured positions; hotspots; Inspector, I/O monitor, source viewer, VGA monitor, IR remote.

### L5 · Site (`client/src/pages/`, `layout/`, `ui/`, `docs/`, `fpga/`)
Pages, navigation, documentation, pin explorer, ball map, motion. [`how-site-works.md`](how-site-works.md).

### L6 · Delivery
Cloudflare Workers (`server/wrangler.jsonc`, `server/worker/`, `client/public/_headers`) · container
(`docker/`, `compose.yaml`) · Node host (`npm start`). [`how-site-works.md`](how-site-works.md#deploying-to-cloudflare),
[`how-containers-work.md`](how-containers-work.md).

### L7 · Quality and automation
`npm run typecheck`, 31 tests, GitHub Actions (CI, deploy, container, security, lint, PR rules, labels, weekly health,
release notes), Dependabot. [`how-ci-works.md`](how-ci-works.md).

## 4. One request, end to end

Opening `/simulator` on the live site:

1. Cloudflare matches no static file for `/simulator` and returns `index.html` (single-page fallback) with the headers
   from `_headers` (CSP, `nosniff`, …). The browser loads `/assets/index-<hash>.js` and `.css` (cached for a year) and the
   fonts from Google Fonts (allowed by the CSP).
2. React Router renders `SimulatorPage`; it powers the board on (`simulator.powerOn()`): 450 ms of simulated
   configuration from the EPCS64, then `siliqonTest.create()`.
3. The clock loop steps the model every animation frame; the board overlay, LCD and panels re-render from snapshots.
4. Selecting a part asks `/api/pins?group=…`: the request runs the Worker (`run_worker_first: /api/*`), which calls
   `handleApi` on the bundled pins and answers JSON with `Cache-Control: max-age=300`.
5. The Verilog tab asks `/api/designs/siliqon_test`; if the API is unreachable it shows the copy bundled into the page.

## 5. Determinism and versioning

- The simulator is deterministic for a given input sequence: a design's state depends only on cycles and inputs, and
  stepping in one chunk or many gives the same state (tested).
- Two version lines, `site-vX.Y.Z` and `verilog-vX.Y.Z`, each with tags, notes and GitHub Releases; the container image
  follows the site version ([`releases/README.md`](releases/README.md)).

## 6. Change recipes: "if you touch X, also touch Y"

| You change | Also change |
|---|---|
| a Verilog file in `designs/` | its model in `client/src/sim/designs/`, a test in `sim.test.ts`, its documentation |
| an API endpoint | `server/src/api.test.ts`, `client/src/lib/api.ts`, [`how-api-works.md`](how-api-works.md) |
| data the API needs | load it in `server/src/index.ts` **and** bundle it in `server/scripts/bundle-data.ts` + `server/worker/index.ts` |
| an external origin (font, image, script) | `CONTENT_SECURITY_POLICY` in `server/src/api.ts` **and** `client/public/_headers` |
| the header height | `HEADER_H` and the sticky offsets in `Docs.tsx` / `Simulator.tsx` |
| a package version | test, then note it; the site version in all three `package.json` + `docs/releases/` |
| a workflow | [`how-ci-works.md`](how-ci-works.md) |

## 7. Known technical debt (2026-11-02)

- No Verilog engine: each design needs a hand-written model.
- Only one design can be loaded; there is no design picker yet.
- The board photo is Terasic's (needs replacing or permission before a public deploy).
- No browser (end-to-end) tests; pages are covered by the smoke test and the unit tests.
- Fonts load from Google Fonts at runtime (bundling them would remove the external origin from the CSP).
