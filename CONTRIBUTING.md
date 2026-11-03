# Contributing to SILIQON

Thank you for helping. SILIQON is an FPGA gaming project for the Terasic DE2-115; this repository holds its website, a
browser simulator of the board, the board's documentation, a small API and the Verilog designs. This guide explains how
the code is organised, how to make one change from start to merge, and which checks run.

New here? Read [`START_HERE.md`](START_HERE.md) first, then [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md).

## Table of contents
- [Architecture overview](#architecture-overview)
- [Getting started](#getting-started)
- [Development setup](#development-setup)
- [Complete one change](#complete-one-change)
- [Verify the changed path](#verify-the-changed-path)
- [CI workflows](#ci-workflows)
- [How to contribute](#how-to-contribute)
- [Pull request process](#pull-request-process)
- [AI-assisted development](#ai-assisted-development)
- [Coding standards](#coding-standards)
- [Working with the Verilog designs](#working-with-the-verilog-designs)
- [Working with the API](#working-with-the-api)
- [Generated files](#generated-files)
- [Versions and releases](#versions-and-releases)
- [Reporting bugs](#reporting-bugs) · [Feature requests](#feature-requests) · [Security](#security) ·
  [Code of Conduct](#code-of-conduct) · [Licence](#licence)

## Architecture overview

The board simulator runs in the browser on TypeScript models of the Verilog designs. A read-only API serves the board's
reference data (pins, device facts, designs). The same API code runs on Node (local, container) and on a Cloudflare
Worker (production). Full picture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Key technologies
| Area | Technology |
|---|---|
| Site | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, React Router 7 |
| Simulator | plain TypeScript classes, Vitest |
| API | Express 5 (Node ≥ 22), Node test runner via tsx |
| Production | Cloudflare Workers with static assets (Wrangler 4) |
| Container | Docker, `node:26-alpine` (Dependabot keeps it current), GitHub Packages |
| Designs | Verilog-2001 (Quartus Prime for a real board) |
| Automation | GitHub Actions, Dependabot |

### Tracks
Two version lines: **site** (`site-vX.Y.Z`: `client/`, `server/`) and **Verilog designs** (`verilog-vX.Y.Z`:
`designs/`). See [Versions and releases](#versions-and-releases).

### Directory structure
```text
client/                 the site (npm workspace)
  src/pages/            one file per route
  src/components/       board/ · sim/ · docs/ · fpga/ · layout/ · ui/
  src/sim/              simulation core (no React) + designs/ (TypeScript models)
  src/data/             documentation text, board component catalogue
  public/               board photo, hero video, favicon, _headers (Cloudflare)
  scripts/              hero video renderer + its source stills
server/                 the API (npm workspace)
  src/                  api.ts (shared) · index.ts (Express) · load.ts · pins/designs/board/fpga · api.test.ts
  worker/               Cloudflare Worker
  scripts/              bundle-data.ts (data for the Worker)
  data/                 pin_assignments.csv (vendor, never edited)
  wrangler.jsonc        Cloudflare configuration
designs/<id>/           Verilog + design.json
docker/ compose.yaml    container image
scripts/                CI scripts (PR rules, PR format)
docs/                   documentation (map: docs/README.md)
.github/                workflows, Dependabot, labeler, templates
```

## Getting started
1. You need Node.js 22 or newer and Git. Docker and Python are optional (container, hero video).
2. Clone the repository and run `npm install`.
3. `npm run dev`, then open http://localhost:5173.
4. Read [`docs/README.md`](docs/README.md) to find the doc for the area you will touch.

## Development setup
```sh
npm install                                  # both workspaces
npm run dev                                  # API :4000 + site :5173

# Checks (CI runs the same ones)
npm run typecheck                            # site, server, Worker
npm test                                     # 15 simulator + 16 API tests
npm run build && PORT=4310 npm start         # the production build, served like a host would
npm run cf:check                             # the Cloudflare Worker bundles (dry run)
node scripts/ci_pr_checks.mjs --uncommitted  # the project rules

# Run things
npm run cf:dev                               # production setup in Cloudflare's runtime, :8787
docker compose up --build                    # the container, :8080
```

### Before you start a change
- `git switch main && git pull`, then a branch: `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `ci/<topic>`,
  `chore/<topic>`.
- Find the doc for the area ([`docs/README.md`](docs/README.md)) and read the "if you touch X, also touch Y" table in
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#6-change-recipes-if-you-touch-x-also-touch-y).

## Complete one change
1. **Branch** from an up-to-date `main`.
2. **Change** the code; keep the change to one topic (about 400 changed lines at most, the PR check warns above that).
3. **Test:** add or update a test for behaviour you changed (`client/src/sim/sim.test.ts`, `server/src/api.test.ts`).
4. **Docs:** update the `docs/how-*-works.md` of the area in the same PR; add a decision row
   (`docs/knowledge/implementation-decisions.md`) for a design choice.
5. **Check locally:** `npm run typecheck && npm test`, and look at the page you changed (desktop and phone width).
6. **Commit** with a message in the PR-title format (below), push, open a PR with the template filled in.
7. **Review:** CI must be green; the PR gets a Cloudflare preview link to try; address comments; squash-merge.

## Verify the changed path
| You changed | Check |
|---|---|
| a page or component | `npm run dev`, the page at desktop and ~390 px width, keyboard focus, with "reduce motion" on |
| the simulator or a design model | `npm test -w client`, then the simulator page: the parts the change affects |
| the API | `npm test -w server`, then `curl http://localhost:4000/api/...` |
| the Worker or `wrangler.jsonc` | `npm run cf:check`, then `npm run cf:dev` and the same `curl` on :8787 |
| the container | `docker build -f docker/siliqon.Dockerfile -t siliqon:local . && docker run --rm -p 8080:8080 siliqon:local` |
| a workflow | push the branch: `workflow-lint.yml` runs actionlint; check the run in the Actions tab |
| the hero video | `python client/scripts/render_hero.py client/scripts/hero-frames client/public/hero`, then the home page |

## CI workflows
Every PR runs: **CI** (type check, tests, build, smoke test, Cloudflare bundle), **PR checks** (project rules), **PR
format** (title and description), the **labeler**, and when relevant **Deploy site** (preview), **Containers** (build and
test the image), **Security audit** and **Workflow lint**. Merges into `main` deploy to Cloudflare and publish the image.
Full table and what a red check means: [`docs/how-ci-works.md`](docs/how-ci-works.md).

## How to contribute
### Contributions we welcome
- Simulator: more board peripherals (PS/2, RS-232, audio, memory), a design picker, accuracy fixes.
- Verilog designs with their TypeScript models, especially the arithmetic battle game.
- Documentation of the DE2-115: corrections with a source (manual section, datasheet).
- Accessibility and performance improvements to the site.
- Tests.

### What we are especially looking for
- A replacement for the board photo that the project owns (see [`SECURITY.md`](SECURITY.md) and the deploy warning in
  [`docs/how-site-works.md`](docs/how-site-works.md#deploying-to-cloudflare)).
- A Verilog simulation engine that can implement `DesignInstance` (decision D2).

## Pull request process
1. Fill in the template: **What**, **Why**, **How it was tested** (the PR format check requires all three).
2. Keep the PR focused; split large changes.
3. CI must be green. Yellow warnings are reminders, read them.
4. Screenshots for visible changes (before → after, desktop and phone).
5. Squash-merge; the PR title becomes the commit on `main`.

### PR title convention
`type(scope): summary`, at most 72 characters, no final period.

| Type | For |
|---|---|
| `feat` | a new feature (page, peripheral, endpoint, design) |
| `fix` | a bug fix |
| `perf` · `refactor` · `style` | faster · restructured without behaviour change · formatting only |
| `test` · `docs` · `build` · `ci` · `chore` | tests · documentation · build or dependencies · workflows · maintenance |
| `revert` | reverting a commit |

Scopes: `sim`, `board`, `site`, `docs`, `api`, `verilog`, `cloudflare`, `containers`, `ci`. Examples:
`feat(sim): PS/2 keyboard`, `fix(site): mobile menu does not open`, `docs(api): endpoint table`.

### Review process
The maintainer reviews within a few days. Review checks behaviour (preview link), tests, docs and the change recipes. A
change to the Verilog is reviewed against its model and tests.

## AI-assisted development
AI tools (Claude Code and others) are welcome. The author of the PR is responsible for every line: read it, run it,
test it. Say in the PR when a substantial part was generated. AI-generated images or video (the hero stills are) are
marked as such in the docs. Never paste secrets or private data into an AI tool.

## Coding standards
### TypeScript (`client/`, `server/`)
- Strict TypeScript; no `any` without a comment explaining why.
- Match the surrounding code: naming, comment density, file structure. Comments explain *why*, not *what*.
- React: function components and hooks; state in the simulator, not in components, when it describes the board.
- Styling with the shared utilities in `client/src/index.css`; follow the design rules in
  [`docs/how-site-works.md`](docs/how-site-works.md#design-rules) (one typeface, sentence case, reduced motion).
- The API stays a pure function in `server/src/api.ts`; no filesystem access outside `server/src/load.ts`.

### Verilog (`designs/`)
- Verilog-2001, one top-level module per design named like its folder; port names as in the pin CSV.
- Synchronous logic on `CLOCK_50`; reset from a key, active low; no latches; `localparam` for every constant.
- A header comment that maps inputs and outputs, like `siliqon_test.v`.

### General
- No secrets in code. No files over 10 MB (CI blocks them).
- Keep the docs true: a change that makes a doc wrong fixes the doc in the same PR.

## Working with the Verilog designs
A Verilog change and its TypeScript model change **together** (CI blocks one without the other), with a test. Steps and
background: [`docs/how-designs-work.md`](docs/how-designs-work.md).

## Working with the API
Add endpoints in `handleApi`; new data must be loaded for Node **and** bundled for the Worker; tests run on both data
paths. Steps: [`docs/how-api-works.md`](docs/how-api-works.md#adding-an-endpoint).

## Generated files
| File | Made by | Commit it? |
|---|---|---|
| `client/dist/`, `server/dist/` | `npm run build` | no (git-ignored) |
| `server/worker/generated/data.json` | `npm run bundle-data -w server` (runs before every Worker build and type check) | no (git-ignored) |
| `server/dist-worker/`, `.wrangler/` | `npm run cf:check`, `wrangler dev` | no (git-ignored) |
| `client/public/hero/hero.mp4`, `hero-poster.jpg` | `client/scripts/render_hero.py` from `client/scripts/hero-frames/` | yes (re-render when a still changes) |
| `package-lock.json` | `npm install` | yes, always together with the `package.json` change |

## Versions and releases
Two tracks, tags `site-vX.Y.Z` and `verilog-vX.Y.Z`; one notes file per version in `docs/releases/`; GitHub Releases
and the container image follow automatically. Rules: [`docs/releases/README.md`](docs/releases/README.md#rules).

## Reporting bugs
Open an issue with the **Bug report** template: what you did, expected vs. actual, screenshots, browser and OS, commit or
site URL.

## Feature requests
Open an issue with the **Feature request** template: the problem, the proposal, alternatives.

## Security
Never report a vulnerability in a public issue. See [`SECURITY.md`](SECURITY.md).

## Code of Conduct
Everyone taking part follows the [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Licence
By contributing you agree that your contribution is released under the project's [MIT License](LICENSE).
