# START HERE

> Read this first: the state of the project, the reading order, and where to continue. Updated 2026-11-02.

## 1. The project in three lines
SILIQON is an FPGA gaming project for the Terasic DE2-115 (Cyclone IV E): a two-player arithmetic battle built in
Verilog. This repository is its website: the board's documentation and a browser simulator of the board that runs the
project's Verilog designs (as TypeScript models), deployed on Cloudflare.

## 2. Where we are (2026-11-02)
- **Site `site-v0.2.0`:** home page with a video hero, simulator, FPGA page, documentation, pin explorer; one typeface,
  new logo, motion, working mobile menu.
- **API:** one shared function for Express and a Cloudflare Worker, security headers, 16 tests.
- **Verilog `verilog-v0.1.0`:** the `siliqon_test` bring-up design and its model (15 simulator tests).
- **Delivery and automation:** Cloudflare deploy workflow (previews per PR), container image on GitHub Packages, 11
  workflows, Dependabot, PR rules.
- **Not done yet:** the game itself; pushing this work, tags and the Cloudflare secrets (repo owner); replacing the
  Terasic board photo before a public deploy. Details: [`docs/log/STATUS.md`](docs/log/STATUS.md).

## 3. Key decisions to know (full list: [`docs/knowledge/implementation-decisions.md`](docs/knowledge/implementation-decisions.md))
| # | Decision |
|---|---|
| D2 | The simulator runs **TypeScript models** of the Verilog, not the Verilog; the two change together |
| D3 | The pin list is the System CD's CSV, **never edited** |
| D5 · D6 | One typeface (Manrope), sentence-case labels, all motion off under reduced motion |
| D8 | The header never gets `backdrop-filter`/`filter`/`transform` (it breaks the mobile menu) |
| D9 · D10 | One `handleApi` for Node and Cloudflare; production on Cloudflare Workers |
| D13 | Two version lines: `site-v*` and `verilog-v*` |

## 4. Read in this order
1. [`README.md`](README.md): what is where, current versions, commands.
2. [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md): install, run, use the simulator.
3. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): layers, versions, change recipes.
4. The `docs/how-*-works.md` for the area you will touch ([`docs/README.md`](docs/README.md) maps them).
5. [`CONTRIBUTING.md`](CONTRIBUTING.md): how a change gets to `main`.

## 5. Setup
```sh
git clone https://github.com/ajsaliba/SILIQON.git
cd SILIQON
npm install          # Node.js ≥ 22
npm run dev          # http://localhost:5173
npm test             # 31 tests
```

## 6. Where to continue
- **Repo owner:** commit and push, tag the two versions, add the Cloudflare secrets and deploy, set branch protection
  ([`docs/log/STATUS.md`](docs/log/STATUS.md#waiting-on-the-repo-owner)).
- **Next feature:** the arithmetic battle game in `designs/` with its model, then a design picker in the simulator.

## 7. End of every session
A [`docs/JOURNAL.md`](docs/JOURNAL.md) entry, [`docs/log/STATUS.md`](docs/log/STATUS.md) up to date, a
[`docs/log/WORKLOG.md`](docs/log/WORKLOG.md) line per commit.
