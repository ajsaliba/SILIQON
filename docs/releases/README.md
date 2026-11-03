# Versions and release notes

SILIQON has two version lines: the **site** (website, simulator and API) and the **Verilog designs**. Each version has
an annotated git tag on `main`, a notes file in this folder (`<tag>.md`), and a GitHub Release made from that file by
[`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml). Site versions also publish a
container image to GitHub Packages.

## Current versions (2026-11-02)
| Track | What | Current version | Status |
|---|---|---|---|
| **Site** | `client/` (React site, board simulator, documentation), `server/` (Express API, Cloudflare Worker) | [`site-v0.2.0`](site-v0.2.0.md) ⭐ "Latest" on GitHub | active; Cloudflare deploy ready (needs the two secrets) |
| **Verilog designs** | `designs/`: Verilog for the DE2-115, each with a TypeScript model in `client/src/sim/designs/` | [`verilog-v0.1.0`](verilog-v0.1.0.md) | active: the bring-up design; the two-player arithmetic battle is next |

## All versions
| Date | Site | Verilog designs |
|---|---|---|
| 2026-11-02 | v0.1.0 first build (simulator, documentation, pin explorer, API) — **not tagged**: it was never committed on its own, its code is part of v0.2.0 | |
| 2026-11-02 | [v0.2.0](site-v0.2.0.md) redesign, video hero, Cloudflare Workers, CI, container package (tag on `662ada4`, pushed 2026-11-03) | [v0.1.0](verilog-v0.1.0.md) `siliqon_test` bring-up design (tag on `662ada4`, pushed 2026-11-03) |

## Software versions in each release
What each site version is built with (exact versions from `package-lock.json`). Bump a version on purpose, in its own
PR, with the tests run; the weekly health check lists what is outdated.

| | site-v0.2.0 |
|---|---|
| Node.js (CI, container) | 22 (`node:22-alpine`); `engines` ≥ 22 |
| React · React DOM · React Router | 19.3.1 · 19.3.1 · 7.18.5 |
| Vite · @vitejs/plugin-react | 8.3.5 · 6.2.1 |
| Tailwind CSS · @tailwindcss/vite | 4.3.3 · 4.3.3 |
| TypeScript | 7.0.2 |
| lucide-react (icons) | 1.66.0 |
| Vitest (simulator tests) | 5.1.0 |
| Express (API server) | 5.3.0 |
| tsx (TypeScript runner, API tests) | 4.23.15 |
| Wrangler · @cloudflare/workers-types | 4.152.0 · 5.20261022.1 (`undici` overridden to 7.30.1, see `SECURITY.md`) |
| Fonts | Manrope (all text), JetBrains Mono (code listings), from Google Fonts |

## Rules
- **Tag names:** `site-vX.Y.Z` and `verilog-vX.Y.Z` ([semantic versioning](https://semver.org/)). The prefix names the
  track, so the two lines never mix. The site's version is also the `version` in `package.json`, `client/package.json`
  and `server/package.json` (keep the three equal).
- **Site:** major = a change that breaks the API or links people may have saved; minor = new pages, simulator features,
  board parts or infrastructure; patch = fixes. Before 1.0.0 a minor may still change the API.
- **Verilog designs:** major = a design's pins or behaviour change in a way that breaks its TypeScript model or its
  documentation; minor = a new design or a new feature in one; patch = fixes. A Verilog change ships together with its
  model (`scripts/ci_pr_checks.mjs` enforces it).
- **Making a release:**
  1. Add `docs/releases/<tag>.md` (first line `# <title>`, then what changed and why, numbers before → after, known
     limits, compare link). For the site, bump the three `package.json` versions in the same PR.
  2. Tag the merge commit on `main` (`git tag -a <tag> -m "<title>" <commit>`) and push the tag.
  3. Update the tables above, and `LATEST` if the new version should be GitHub's "Latest".
  4. Merge the PR. The workflow creates or updates the Releases. It can also be run by hand from the Actions tab.
- **The container image follows the site tags:** pushing `site-vX.Y.Z` publishes `ghcr.io/ajsaliba/siliqon:X.Y.Z`
  (`containers.yml`, after the image passes its test). Every push to `main` moves `:latest`. Guide:
  [`docs/how-containers-work.md`](../how-containers-work.md).
