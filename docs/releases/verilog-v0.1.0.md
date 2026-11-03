# Verilog designs v0.1.0: the siliqon_test bring-up design · current version

**Tag:** `verilog-v0.1.0` · **Date:** 2026-11-02 (tag pushed 2026-11-03) · **Commit:** `662ada4` (branch `feat/site-v0.2.0`) · **Track:** Verilog designs (`designs/`)

**This is the current version of the Verilog designs** and the first tagged one. It holds one design, the board
bring-up test that exercises every user-visible peripheral the SILIQON simulator draws. The two-player arithmetic
battle that SILIQON is built for comes in a later version.

## Contents
- **`designs/siliqon_test/siliqon_test.v`** (384 lines, top-level module `siliqon_test`), manifest `design.json`.
  - **ALU:** `SW[7:0]` is operand A, `SW[15:8]` operand B, `SW[17:16]` the operation (00 ADD, 01 SUB, 10 MUL, 11 XOR).
    A shows on HEX7–HEX6, B on HEX5–HEX4, the 16-bit result on HEX3–HEX0 (hexadecimal, active-low segments).
  - **LEDs:** `LEDR[17:0]` mirror the switches; `LEDG[7:0]` run a bouncing scanner (one step every 5,000,000 cycles =
    0.1 s at 50 MHz); `LEDG[8]` blinks a 1 Hz heartbeat.
  - **Keys** (debounced, active low): KEY0 reset, KEY1 hold to pause, KEY2 hold for 4× speed, KEY3 hold for the lamp
    test (every LED and segment on).
  - **LCD:** an HD44780 driver writes the title on line 1 and the live equation on line 2.
  - **VGA:** 640 × 480 at 60 Hz, colour bars and the result's bits as cells.
- **Its TypeScript model** `client/src/sim/designs/siliqonTest.ts` (cycle-level, implements `DesignInstance`), which is
  what the simulator runs. `client/src/sim/sim.test.ts` checks the model against the Verilog's behaviour: ALU wrap at
  16 bits, display and LED mapping, scanner timing and bounce, heartbeat, LCD initialisation and text, reset, paused
  clock, lamp test and the VGA picture.
- Pin assignments from `DE2_115_pin_assignments.csv` (DE2-115 System CD), served by the API as `server/data/pin_assignments.csv`.

## Known limits
- The design has been modelled and documented, not yet compiled in Quartus and run on a physical board in this
  repository; record that run (Quartus version, resource use, timing) in the next version's notes.
- The simulator does not interpret the Verilog: a change to `siliqon_test.v` needs the same change in
  `siliqonTest.ts` (CI enforces that both change together).

**Compare:** first tagged release (no earlier tag).
