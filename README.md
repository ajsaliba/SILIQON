# SILIQON: an FPGA game and a DE2-115 digital twin

SILIQON is an FPGA-based gaming project built with Verilog on the **Terasic DE2-115** (Altera Cyclone IV E): a two-player
arithmetic battle powered by digital logic, ALU operations, IR controls, real-time timers, VGA graphics and the board's
switches, keys, LEDs and displays. This repository is its **website**: the DE2-115's documentation and an **interactive
simulator of the board** that runs in the browser, built with React, Tailwind CSS, TypeScript, Node.js and Express, and
deployed on Cloudflare Workers.

- Documentation map (one file per question): [`docs/README.md`](docs/README.md)
- Knowledge base (module map, assumptions, decisions): [`docs/knowledge/`](docs/knowledge/README.md)
- Versions and release notes: [`docs/releases/`](docs/releases/README.md) and the repository's GitHub Releases

![SILIQON home page: the video hero, an engineer writing Verilog](docs/figures/screens/site-home.jpg)

> **New here? Read [`START_HERE.md`](START_HERE.md) first** (state of the project, reading order, where to continue).

## Current version (main, 2026-11-02)
The repository holds two version lines. Each has its own tags and release notes
([rules](docs/releases/README.md#rules)).

| Track | Current version | What it is |
|---|---|---|
| **Site** (`client/`, `server/`) | **[`site-v0.2.0`](docs/releases/site-v0.2.0.md)** ⭐ Latest | the website, the board simulator, the documentation and the API. v0.2.0 = redesign (one typeface, new logo, video hero, motion, working mobile menu), Cloudflare Workers, security headers, API tests, 11 GitHub workflows, the container package. v0.1.0 (first build) was not tagged |
| **Verilog designs** (`designs/`) | [`verilog-v0.1.0`](docs/releases/verilog-v0.1.0.md) | the `siliqon_test` bring-up design (ALU, LEDs, 7-segment, LCD, VGA) and its TypeScript model |

**Where the project stands:**
- The site and simulator are complete for the bring-up design: power, configuration (EPCS64 / JTAG, SW19), switches,
  keys, LEDs, 7-segment displays, the LCD, VGA and the IR remote all work; 31 tests pass.
- Cloudflare deployment is ready: every PR gets a preview, every merge deploys. It needs the two repository secrets
  ([how-site-works](docs/how-site-works.md#deploying-to-cloudflare)), and the board photo must be replaced (or Terasic's
  permission obtained) **before** the first public deploy.
- The arithmetic battle game itself is the next Verilog design.

| Part | Where | Status | Doc |
|---|---|---|---|
| Website: home (video hero), FPGA page, documentation, pin explorer | `client/src/pages/`, `components/`, `data/` | done; one typeface, sentence-case UI, motion with reduced-motion support | [how-site-works](docs/how-site-works.md) |
| Board simulator: board model, LCD (HD44780), VGA, 7-segment, IR, panels | `client/src/sim/`, `components/board/`, `components/sim/` | done for the user I/O; 15 tests | [how-simulator-works](docs/how-simulator-works.md) |
| API: pins, board, FPGA, designs — one `handleApi` for Express and the Cloudflare Worker | `server/` | done; security headers + CSP; 16 tests | [how-api-works](docs/how-api-works.md) |
| Verilog designs + TypeScript models | `designs/`, `client/src/sim/designs/` | `siliqon_test`; the game is next | [how-designs-work](docs/how-designs-work.md) |
| Cloudflare Workers (static assets + API Worker, preview per PR) | `server/wrangler.jsonc`, `server/worker/`, `client/public/_headers` | ready; needs the two secrets | [how-site-works](docs/how-site-works.md#deploying-to-cloudflare) |
| Container image on GitHub Packages | `docker/`, `compose.yaml` | build → test → publish on every push to `main` | [how-containers-work](docs/how-containers-work.md) |
| GitHub Actions (CI, deploy, containers, security, lint, PR rules and format, labels, weekly health, release notes) | `.github/`, `scripts/` | runs on every PR into `main` | [how-ci-works](docs/how-ci-works.md) |
| The two-player arithmetic battle | — | planned | |

## The simulator
`npm run dev` (http://localhost:5173/simulator) or the live site's `/simulator` is a digital twin of the DE2-115, drawn on
a real photograph of the board with every live part overlaid at its measured position. Nothing runs on a server: the
loaded design runs in the browser as a cycle-level TypeScript model of its Verilog.

| Where | What you see |
|---|---|
| **Toolbar** | power, status (configuring → running), pause, clock speed 0.1× – 2×, Program FPGA (JTAG), Program EPCS64, switches to 0, keyboard shortcuts |
| **The board** | the photo with live LEDs, 7-segment digits, LCD dots, slide-switch levers, push-buttons, the power switch and SW19; every part is clickable |
| **Side panel** | **Inspector** (the selected part, its live state, its FPGA pins, a link to its docs) · **I/O monitor** (inputs and outputs as bits and hex, decoded displays, event log) · **Verilog** (the design's source) |
| **Below the board** | the **VGA monitor**, the **IR remote**, and a guide to the test design's controls |

The test design: SW7–0 = A, SW15–8 = B, SW17–16 = ADD / SUB / MUL / XOR → HEX7–6 A, HEX5–4 B, HEX3–0 the result, the LCD
shows the equation. KEY0 reset · KEY1 pause · KEY2 4× · KEY3 lamp test; hold `Z X C V` for KEY3 … KEY0.
Full description: [how-simulator-works](docs/how-simulator-works.md).

## Screenshots
Site `v0.2.0` (2026-11-02, Chrome, 1440 × 900), served by the Cloudflare Worker locally (`npm run cf:dev`):

| | |
|---|---|
| ![Simulator](docs/figures/screens/site-simulator.jpg) | ![Cyclone IV E page](docs/figures/screens/site-fpga.jpg) |
| The simulator, powering up with the test design | The Cyclone IV E page |
| ![Documentation: LCD](docs/figures/screens/site-docs-lcd.jpg) | ![Pin explorer](docs/figures/screens/site-pin-explorer.jpg) |
| Documentation: the 16 × 2 LCD module | The pin explorer: all 525 assigned pins |

| Phone (390 px), menu open | The five stills of the hero video (generated with Figma AI) |
|---|---|
| ![Mobile menu](docs/figures/screens/site-mobile-menu.jpg) | ![Hero video stills](docs/figures/hero-frames.jpg) |

To refresh the screenshots: `npm run cf:dev`, then capture `http://localhost:8787/<page>` at 1440 × 900 with reduced
motion on (so every section is visible), and save them as JPEG in `docs/figures/screens/`.

## Setup (Windows, macOS or Linux, Node.js ≥ 22)
```
npm install          # both workspaces (client, server) from package-lock.json
```
Optional: Docker (the container), Python 3 with `pillow numpy imageio-ffmpeg` (only to re-render the hero video), a
Cloudflare account (only to deploy). The DE2-115 System CD archive is not needed: the one file used from it,
`DE2_115_pin_assignments.csv`, is committed as `server/data/pin_assignments.csv`.

To use an older version, check out its tag, for example `git checkout site-v0.2.0`.

## Run
```
npm run dev                  # API on :4000 + Vite on :5173 → http://localhost:5173
npm test                     # 15 simulator tests (Vitest) + 16 API tests (Node test runner)
npm run typecheck            # TypeScript: site, server, Cloudflare Worker
npm run build                # client/dist + server/dist
npm start                    # the built site and API on PORT (default 4000)
npm run cf:dev               # the production setup in Cloudflare's runtime at http://localhost:8787
npm run cf:check             # the Worker bundles (dry run, no account needed)
node scripts/ci_pr_checks.mjs --uncommitted   # the project rules CI checks on a PR
python client/scripts/render_hero.py client/scripts/hero-frames client/public/hero   # re-render the hero video
```

### API
| Endpoint | Returns |
|---|---|
| `GET /api/health` | service status and pin count |
| `GET /api/board` | board specifications |
| `GET /api/fpga` | EP4CE115F29C7 resources and per-bank I/O usage on the DE2-115 |
| `GET /api/pins?group=&q=` | the 525 assigned FPGA pins, filterable |
| `GET /api/pins/groups` | peripheral groups with pin counts |
| `GET /api/designs` | design manifests from `designs/` |
| `GET /api/designs/:id` | manifest plus Verilog sources |

Read-only (`GET`/`HEAD`), JSON, with security headers. Details: [how-api-works](docs/how-api-works.md).

## Deploy on Cloudflare
Production runs on **Cloudflare Workers with static assets**: Cloudflare serves the built site, and a Worker answers
`/api/*` through the same code as the Express server (`server/wrangler.jsonc`).
```
npx wrangler login           # once
npm run cf:deploy            # build + deploy → https://siliqon.<your-subdomain>.workers.dev
npm run cf:preview -- demo   # a preview version → https://demo-siliqon.<your-subdomain>.workers.dev
```
From GitHub: add the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; then every PR gets a preview
link and every merge into `main` deploys (`.github/workflows/deploy-site.yml`). Step-by-step setup, settings and
rollback: [how-site-works](docs/how-site-works.md#deploying-to-cloudflare).

> [!WARNING]
> The board photo (`client/public/board/de2-115-top.jpg`) is Terasic's (DE2-115 User Manual, Figure 2-1, annotations
> removed). Replace it, or get permission, before deploying the site publicly.

## Run with Docker (no setup)
Every push to `main` publishes the container image as a GitHub Package of this repository (guide
[`docs/how-containers-work.md`](docs/how-containers-work.md)): `ghcr.io/ajsaliba/siliqon`, the site and the API on
Node (Alpine; Node 26 on `main`, Node 22 in `0.2.0`).
```
docker run --rm -p 8080:8080 ghcr.io/ajsaliba/siliqon:latest    # → http://localhost:8080
docker run --rm -p 8080:8080 ghcr.io/ajsaliba/siliqon:0.2.0     # a fixed version (tag site-v0.2.0)
docker compose up --build                                       # built from your checkout
```
While the repository is private the package is too: `docker login ghcr.io` with a token that has `read:packages` first.

## Repository layout
Every tracked directory, top to bottom.

### Root files
| File | What |
|---|---|
| `README.md` | this file |
| `START_HERE.md` | state of the project, reading order, where to continue |
| `CONTRIBUTING.md` | how to contribute: architecture overview, setup, one change from start to PR, which checks per change, CI workflows, PR rules, AI-assisted development, coding standards, Verilog and API changes, generated files, releases |
| `SECURITY.md` | security policy: supported versions, how to report a vulnerability privately, response times, how each part is protected, scope |
| `CODE_OF_CONDUCT.md` | Code of Conduct (Contributor Covenant 2.1, adapted): expected behaviour, how to report privately, enforcement steps |
| `LICENSE` | MIT (code; the board photo and vendor data keep their owners' terms, below) |
| `package.json` · `package-lock.json` | npm workspaces `client` + `server`, the root scripts (`dev`, `build`, `test`, `typecheck`, `cf:*`), the `undici` override · locked versions |
| `.gitattributes` · `.gitignore` · `.dockerignore` | LF line endings, binary files · build output, Worker bundle data, `.env`, the System CD archive · what never goes into an image build |
| `compose.yaml` | run the container on one machine (`docker compose up`) |

### `client/`: the website and the simulator
| Path | What |
|---|---|
| `client/index.html` · `vite.config.ts` · `tsconfig.json` | page shell (fonts, favicon) · Vite with the React and Tailwind plugins and the `/api` proxy · TypeScript settings |
| `client/src/App.tsx` · `main.tsx` · `index.css` | routes and page fade · entry · design tokens and shared utilities (`btn-*`, `eyebrow`, `label`, reveal, reduced motion) |
| `client/src/pages/` | `Home` (video hero, entry cards, live board, FPGA band, peripherals) · `Simulator` · `Fpga` · `Docs` · `NotFound` |
| `client/src/components/` | `layout/` (`Navbar`, `Footer`, `Logo`) · `board/` (`Board`, `parts`: the photo with SVG overlays) · `sim/` (`Inspector`, `IoMonitor`, `SourceViewer`, `VgaMonitor`, `IrRemote`) · `docs/` (`blocks`, `BlockDiagram`, `PinExplorer`, `TestDesignDoc`) · `fpga/` (`BallMap`) · `ui/` (`Reveal`, `BoardCrop`, `CodeBlock`, `PinTable`) |
| `client/src/sim/` | the simulation core, no React: `simulator.ts`, `types.ts` (`DesignInstance`), `hd44780.ts`, `vga.ts`, `font5x8.ts`, `sevenSegment.ts`, `useSimulator.ts`, `designs/siliqonTest.ts`, `sim.test.ts` |
| `client/src/data/` · `lib/` | documentation text (`docs.tsx`) and the board's component catalogue (`components.ts`) · `api.ts` (fetch hook, types) |
| `client/public/` | `board/de2-115-top.jpg` · `hero/hero.mp4` + `hero-poster.jpg` · `favicon.svg` · `_headers` (Cloudflare response headers) |
| `client/scripts/` | `render_hero.py` and `hero-frames/` (the five stills the hero video is cut from) |

### `server/`: the API, on Node and on Cloudflare
| Path | What |
|---|---|
| `server/src/api.ts` | `handleApi` (every endpoint), `SECURITY_HEADERS`, `CONTENT_SECURITY_POLICY` |
| `server/src/index.ts` · `load.ts` | the Express app (headers, `/api`, the built site) · Node-only loading of the pins and designs from disk |
| `server/src/pins.ts` · `designs.ts` · `board.ts` · `fpga.ts` | pin CSV parsing and grouping · design store · board facts · device facts and bank summary |
| `server/src/api.test.ts` | 16 tests on both data paths (disk and bundled) + `_headers` consistency |
| `server/worker/index.ts` · `wrangler.jsonc` · `tsconfig.worker.json` | the Cloudflare Worker · its configuration · its type check |
| `server/scripts/bundle-data.ts` | bundles the pins and designs for the Worker (`worker/generated/`, git-ignored) |
| `server/data/pin_assignments.csv` | `DE2_115_pin_assignments.csv` from the DE2-115 System CD (vendor data, never edited) |

### `designs/`: Verilog for the DE2-115
| Path | What |
|---|---|
| `designs/siliqon_test/` | `siliqon_test.v` (bring-up: ALU, LEDs, 7-segment, LCD, VGA) + `design.json` |

### `docker/` and `scripts/`
| Path | What |
|---|---|
| `docker/siliqon.Dockerfile` | the container image (two stages, non-root, health check), published as `ghcr.io/ajsaliba/siliqon` |
| `scripts/ci_pr_checks.mjs` · `ci_pr_format.mjs` | the project rules and the PR title/description check (CI; run locally too) |

### `docs/`: documentation
| Path | What |
|---|---|
| `docs/README.md` | documentation map: which file answers which question |
| `docs/USER_GUIDE.md` · `ARCHITECTURE.md` · `JOURNAL.md` | how to use it · all layers, languages, libraries and versions · the project story |
| `docs/how-*-works.md` | one per area: site (incl. Cloudflare), simulator, API, designs, CI, containers |
| `docs/releases/` | **one notes file per version**, the version tables (incl. software versions) and the release rules |
| `docs/knowledge/` | `README.md` (module map) · `implementation-decisions.md` (D1–D15) · `assumptions.md` (every assumed number and its source) |
| `docs/log/` | `STATUS.md` (where things stand, what waits on whom) · `WORKLOG.md` (commit-level log) |
| `docs/figures/` | screenshots (`screens/`) and the hero stills sheet |

### `.github/`: automation
| Path | What |
|---|---|
| `.github/workflows/` | **`ci.yml`** (type check, tests, build, smoke test of the built server, Cloudflare bundle; artifact `site-build`) · **`deploy-site.yml`** (Cloudflare Workers: a preview per PR, production on merge into `main`) · **`containers.yml`** (build the image → test it → publish to GitHub Packages) · **`security.yml`** (npm audit) · **`workflow-lint.yml`** (actionlint) · `pr-checks.yml` (project rules) · **`pr-format.yml`** (PR title + description) · `label.yml` · `weekly.yml` (health, sizes, outdated packages, live site) · **`release-notes.yml`** (GitHub Releases from `docs/releases/`) |
| `.github/dependabot.yml` · `labeler.yml` · `pull_request_template.md` · `ISSUE_TEMPLATE/` | action + base image updates · PR labels by path · PR description (What / Why / How it was tested) · bug report and feature request forms |

## License and data
The code is released under the [MIT License](LICENSE). Third-party material keeps its own terms:
the board photograph (`client/public/board/de2-115-top.jpg`, DE2-115 User Manual Figure 2-1) and the pin assignments
(`server/data/pin_assignments.csv`, DE2-115 System CD) are © Terasic Technologies; the board and device facts are taken
from the DE2-115 User Manual (Terasic) and the Cyclone IV Device Handbook (Altera/Intel). DE2-115 and Cyclone are
trademarks of their respective owners. The five stills of the hero video were generated with Figma AI for this project.
