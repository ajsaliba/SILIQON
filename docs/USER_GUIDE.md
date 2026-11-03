# 🔌 SILIQON: User Guide

> Part A explains what SILIQON is, in plain words. Part B is how to install, run and use it. Commands here are the
> reference ✅; other files link to this one.

# Part A · What it is

## 1. The project in plain words

SILIQON is an FPGA-based gaming project for the **Terasic DE2-115** board (Altera Cyclone IV E). The game, a two-player
arithmetic battle, is built in Verilog from digital logic: an ALU, IR remote controls, real-time timers, VGA graphics and
the board's switches, keys, LEDs and displays.

This repository is the project's **website**: documentation of the DE2-115 and an **interactive simulator** of the board
that runs in the browser. You can power the board, flip its switches, press its keys and watch the LEDs, 7-segment
displays, the LCD and a VGA monitor react exactly as the loaded Verilog design would make them.

## 2. The pieces you can see and use

| Piece | Where | What it's for |
|---|---|---|
| **Home page** | `/` | the project at a glance; a live board you can power on right there |
| **Simulator** | `/simulator` | the full digital twin: board, toolbar, Inspector, I/O monitor, Verilog, VGA monitor, IR remote |
| **Cyclone IV E** | `/fpga` | the FPGA: part number, resources, architecture, I/O banks and the ball map |
| **Documentation** | `/docs/<topic>` | every part of the board, from power-up and configuration to memory and expansion headers |
| **Pin explorer** | `/docs/pins` | all 525 assigned FPGA pins, by peripheral, searchable |
| **Verilog designs** | `/docs/test-design` | the bring-up design, what it does and its source |
| **API** | `/api/…` | the same data as JSON ([`how-api-works.md`](how-api-works.md)) |

# Part B · How to use it

## 3. Install (Windows, macOS or Linux)

You need **Node.js 22 or newer** (`node -v`) and npm. Git to clone.

```sh
git clone https://github.com/ajsaliba/SILIQON.git
cd SILIQON
npm install
```

Optional: Docker (to run the container), Python 3 with Pillow, NumPy and imageio-ffmpeg (only to re-render the hero
video), a Cloudflare account (only to deploy).

## 4. Quick start (2 minutes)

```sh
npm run dev
```

Open http://localhost:5173. The API runs on port 4000 behind Vite's proxy. Go to **Simulator**: the board powers on and
loads the test design. Flip SW0–SW7 and SW8–SW15 (two numbers) and read the sum on the 7-segment displays and the LCD.

## 5. Command reference

| Command | What it does |
|---|---|
| `npm run dev` | API (tsx watch, :4000) + site (Vite, :5173) together |
| `npm run build` | production build: `client/dist` + `server/dist` |
| `npm start` | the built site and API on `PORT` (default 4000) |
| `npm test` | 15 simulator tests (Vitest) + 16 API tests (Node test runner) |
| `npm run typecheck` | TypeScript for the site, the server and the Cloudflare Worker |
| `npm run cf:dev` | the production setup in Cloudflare's runtime at http://localhost:8787 |
| `npm run cf:check` | the Worker bundles (dry run, no account) |
| `npm run cf:deploy` | build and deploy to Cloudflare (`npx wrangler login` first, or the two env vars) |
| `npm run cf:preview -- <alias>` | upload a preview version at `https://<alias>-siliqon.<subdomain>.workers.dev` |
| `docker compose up --build` | the container from your checkout at http://localhost:8080 |
| `docker run --rm -p 8080:8080 ghcr.io/ajsaliba/siliqon:latest` | the published container |
| `node scripts/ci_pr_checks.mjs --uncommitted` | the project-rule check CI runs on PRs |
| `python client/scripts/render_hero.py client/scripts/hero-frames client/public/hero` | re-render the hero video |

## 6. Using the simulator

| You want to… | Do this |
|---|---|
| Turn the board on or off | the **Power** button in the toolbar, or click the red power switch on the board |
| Set an input | click a slide switch (up = 1); **Switches to 0** resets all |
| Press a key | click and hold KEY0–KEY3, or hold `Z X C V` (= KEY3 … KEY0, left to right like on the board) |
| Load the design again | **Program FPGA** (JTAG, SW19 in RUN; lost at power-off) or **Program EPCS64** (SW19 in PROG; used at power-up) |
| Slow it down or stop the clock | **Clock** 0.1× – 2×, **Pause** (combinational outputs such as LEDR = SW still follow the switches) |
| Learn about a part | click it: the **Inspector** shows what it is, its live state, its FPGA pins and a link to its docs |
| See every signal | **I/O monitor**: inputs, outputs, decoded displays, the event log |
| Read the Verilog | the **Verilog** tab |
| Use the remote | the **IR remote** panel sends NEC frames to the IR receiver |

The test design: SW7–0 = A, SW15–8 = B, SW17–16 = operation (ADD, SUB, MUL, XOR). KEY0 reset, KEY1 pause, KEY2 4×
speed, KEY3 lamp test. Details: [`how-designs-work.md`](how-designs-work.md#the-bring-up-design-siliqon_test).

## 7. Main workflows

### 7.1 Change the site
Branch (`feat/<topic>`), `npm run dev`, change, `npm run typecheck && npm test`, open a PR with the template. CI checks
it, the PR gets a Cloudflare preview link, and the merge deploys. Rules: [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

### 7.2 Change a Verilog design
Change the `.v` **and** its model in `client/src/sim/designs/`, add a test, update its docs
([`how-designs-work.md`](how-designs-work.md)). CI blocks one without the other.

### 7.3 Make a release
Notes file in `docs/releases/`, version bump, tag, merge ([`releases/README.md`](releases/README.md#rules)). The GitHub
Release and the container image follow automatically.

### 7.4 Deploy
Automatic on merge once the Cloudflare secrets exist ([`how-site-works.md`](how-site-works.md#deploying-to-cloudflare)).

### 7.5 End of a work session (5 minutes)
A [`JOURNAL.md`](JOURNAL.md) entry, [`log/STATUS.md`](log/STATUS.md) up to date, a line in
[`log/WORKLOG.md`](log/WORKLOG.md) per commit.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `npm install` fails on Node < 22 | install Node 22 or newer |
| The pin table says the API is not running | use `npm run dev` (starts both), not `npm run dev -w client` alone |
| Port 4000 or 5173 is busy | stop the other process, or `PORT=4100 npm run dev -w server` and change the proxy in `client/vite.config.ts` |
| The board stays dark after power-on | SW19 is in PROG: the FPGA is unconfigured. Set RUN and power-cycle, or Program FPGA |
| The hero video doesn't play | your system asks for reduced motion (by design), or autoplay is blocked: press play |
| More | [`how-site-works.md`](how-site-works.md#troubleshooting) |

## 9. Glossary

| Term | Meaning |
|---|---|
| **FPGA** | a chip whose logic is configured by a bitstream; here the Cyclone IV E EP4CE115F29C7 |
| **Bitstream / `.sof` / `.pof`** | the configuration; `.sof` goes over JTAG (volatile), `.pof` into the EPCS64 |
| **EPCS64** | the board's serial flash that configures the FPGA at power-up (Active Serial) |
| **JTAG / USB-Blaster** | the programming cable built into the board |
| **SW19 (RUN/PROG)** | selects loading from the EPCS64 (RUN) or writing it (PROG) |
| **HEX0–HEX7** | the eight 7-segment digits; active low (0 lights a segment) |
| **HD44780** | the controller inside the 16 × 2 character LCD |
| **Digital twin** | the browser model of the board that behaves like the hardware |
| **Model** | the TypeScript version of a Verilog design that the simulator runs |
| **Worker** | the Cloudflare program that answers `/api/*` in production |
