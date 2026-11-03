# How the Verilog designs work (`designs/`)

Each folder in `designs/` is one FPGA design for the DE2-115: its Verilog sources and a `design.json` manifest. The API
serves them (`/api/designs`), the site shows their source, and the simulator runs a TypeScript model of each.

## A design folder

```text
designs/siliqon_test/
  design.json        manifest
  siliqon_test.v     Verilog (top-level module siliqon_test)
```

```json
{
  "name": "SILIQON Test Design",
  "description": "Board bring-up design: …",
  "topLevel": "siliqon_test",
  "files": ["siliqon_test.v"],
  "uses": ["SW", "KEY", "LEDR", "LEDG", "HEX0-7", "LCD", "VGA"]
}
```

The folder name is the design's id (letters, digits, `_`, `-`). `files` lists every source, relative to the folder.
`uses` names the board peripherals the design drives or reads. CI (`scripts/ci_pr_checks.mjs`) checks every manifest has
these keys and that every listed file exists.

## Pin assignments

Top-level port names follow the DE2-115 System CD's `DE2_115_pin_assignments.csv` (`CLOCK_50`, `SW[17:0]`, `KEY[3:0]`,
`LEDR[17:0]`, `LEDG[8:0]`, `HEX0`–`HEX7`, `LCD_*`, `VGA_*`, …), so that file can be imported into a Quartus project as
is. The same file is `server/data/pin_assignments.csv` and the site's pin explorer.

## The bring-up design (`siliqon_test`)

Exercises every peripheral the simulator draws. Version notes: [`releases/verilog-v0.1.0.md`](releases/verilog-v0.1.0.md).

| Input | Does | Output |
|---|---|---|
| `SW[7:0]`, `SW[15:8]` | operands A and B | HEX7–HEX6 = A, HEX5–HEX4 = B (hex) |
| `SW[17:16]` | ALU op: 00 ADD, 01 SUB, 10 MUL, 11 XOR | HEX3–HEX0 = 16-bit result |
| — | `LEDR[17:0]` mirror the switches | `LEDG[7:0]` bouncing scanner (every 5,000,000 cycles = 0.1 s), `LEDG[8]` 1 Hz heartbeat |
| KEY0 / KEY1 / KEY2 / KEY3 | reset / hold to pause / hold for 4× / hold for lamp test (all on) | |
| — | HD44780 driver | LCD line 1 `SILIQON DE2-115`, line 2 the equation, e.g. `2A+17=0041 ADD` |
| — | 640 × 480 at 60 Hz (25 MHz pixel enable from `CLOCK_50`) | VGA colour bars + the result's bits as cells |

## The TypeScript model: why, and keeping it in step

The simulator does not interpret Verilog (D2). Each design has a cycle-level model in `client/src/sim/designs/` that
implements `DesignInstance` ([`how-simulator-works.md`](how-simulator-works.md)), and `client/src/sim/simulator.ts`
loads it. So **the Verilog and its model must change together**:

1. Change the Verilog.
2. Make the same change in the model (same counters, same divisors, same byte sequence to the LCD, same pixels).
3. Add or adjust a test in `client/src/sim/sim.test.ts` that pins the behaviour (cycle counts, outputs).
4. Update the design's documentation (`client/src/components/docs/TestDesignDoc.tsx`, `client/src/data/docs.tsx`) and
   this file if the behaviour visible to users changed.

CI refuses a PR that changes `designs/<id>/*.v` without touching `client/src/sim/designs/`.

## Adding a design

1. `designs/<id>/design.json` + the Verilog, ports named as in the pin CSV.
2. A model `client/src/sim/designs/<id>.ts` exporting a `Design` (`id`, `name`, `topLevel`, `fallbackSource`,
   `create()`), and tests.
3. Offer it in the simulator (today `simulator.ts` holds the test design; a design picker is the natural next step).
4. A release note `docs/releases/verilog-vX.Y.Z.md` (minor version bump).

## Building on a real board

Create a Quartus Prime project for device `EP4CE115F29C7`, add the Verilog, import `DE2_115_pin_assignments.csv`
(Assignments → Import Assignments), compile, and program over JTAG (USB-Blaster, SW19 in RUN) or write the `.pof` to the
EPCS64 (SW19 in PROG). The site's documentation covers both: `/docs/configuration`.
