# How the simulator works (`client/src/sim/`, `client/src/components/board/`)

The simulator is a digital twin of the DE2-115 that runs entirely in the browser. You power the board, flip switches,
press keys, point the IR remote at it, and watch the LEDs, 7-segment displays, the LCD and a VGA monitor respond as the
loaded design would make them. Nothing runs on a server.

## The layers

```text
React UI        pages/Simulator.tsx · components/board/ (photo + SVG overlays) · components/sim/ (panels)
                         │ useSimulator() — subscribes to snapshots
Board model     sim/simulator.ts — power, configuration (EPCS64 / JTAG), SW19, clock loop, IR, event log
                         │ step(inputs, cycles, io) / outputs()
Design          sim/types.ts DesignInstance ← sim/designs/siliqonTest.ts (TypeScript model of the Verilog)
                         │ byte writes, pixels
Peripherals     sim/hd44780.ts (LCD controller) · sim/vga.ts (framebuffer) · sim/font5x8.ts · sim/sevenSegment.ts
```

The UI depends only on the board model and the `DesignInstance` interface, never on a specific design. That is the
seam where a real Verilog simulation engine can replace the hand-written models later (D2).

## The board model (`simulator.ts`)

One shared `Simulator` instance (`simulator`) holds the board's state.

| State | Values | Meaning |
|---|---|---|
| `power` | `off` · `configuring` · `running` · `unconfigured` | off; loading a bitstream (450 ms of simulated time); the design runs; powered but empty (SW19 in PROG at power-up) |
| `runProg` | `RUN` · `PROG` | SW19: RUN loads the EPCS64 at power-up and allows JTAG; PROG allows writing the EPCS64 |
| `inputs` | `sw` (18 bits, 1 = up), `key` (4 bits, active low: 1 = released) | what the board drives into the FPGA |
| `speed` · `paused` | 0.1×–2× · on/off | simulated time per real time; a paused clock still updates combinational outputs (LEDR = SW) |

**Actions:** `togglePower` / `powerOn` / `powerOff`, `programJtag()` (volatile, only in RUN), `programEpcs()` (only in
PROG; used at the next power-up), `setRunProg`, `setSwitch` / `toggleSwitch` / `setAllSwitches`, `setKey`,
`sendIr(frame)` (an NEC frame, ~68 ms on the IR LED), `setPaused`, `setSpeed`, `reconfigure()` (like pulling nCONFIG).
The board ships with the SILIQON test design in its EPCS64, like a real board with a programmed configuration device.

**The clock loop.** `requestAnimationFrame` drives it. Each frame converts elapsed wall time × speed into `CLOCK_50`
cycles (50 MHz; gaps over 100 ms, e.g. a background tab, are clamped) and calls the design's `step()` once with
constant inputs. A new snapshot is published when an output changed, or at least four times a second for the time
readouts, so React re-renders only when something visible moved. `useSimulator()` subscribes a component to it.

**Event log.** Configuration, CONF_DONE, programming, IR frames and power changes are logged with their simulated time
(last 80), shown in the I/O monitor.

## Designs (`sim/types.ts`, `sim/designs/`)

```ts
interface DesignInstance {
  step(inputs: BoardInputs, cycles: number, io: Peripherals): void; // advance by `cycles` CLOCK_50 cycles
  outputs(): BoardOutputs;                                          // LEDR, LEDG, HEX0–HEX7 (active-low patterns)
  onIr?(frame: IrFrame): void;
}
```

`siliqonTest.ts` models `designs/siliqon_test/siliqon_test.v` at cycle level: counters advance in bulk, but every event
(scanner tick, heartbeat toggle, LCD byte latch) lands on the same `CLOCK_50` cycle as in the Verilog, so stepping in one
chunk or many gives the same state (a test checks it). How to keep model and Verilog in step:
[`how-designs-work.md`](how-designs-work.md).

## Peripherals

- **LCD (`hd44780.ts`).** The HD44780 controller inside the 16 × 2 module: the same byte writes the FPGA makes on
  `LCD_DATA` with `LCD_RS` choosing instruction or data. 80 bytes of DDRAM (line 1 at `0x00`, line 2 at `0x40`), 8
  CGRAM characters, entry mode, display shift, display on/off. The A00 font ROM is `font5x8.ts`. The module keeps its
  state across an FPGA reset and comes up blank after a power cycle, like the real part.
- **VGA (`vga.ts`).** What the monitor receives: designs paint pixels and set `synced` while they produce valid HS/VS
  timing; the monitor panel shows "No signal" otherwise.
- **7-segment (`sevenSegment.ts`).** Active-low patterns `{g,f,e,d,c,b,a}` for 0–F, and a best-effort decode for the I/O
  monitor.

## The board on screen (`components/board/`)

`Board.tsx` draws a real top-view photo of the DE2-115 (976 × 730 px, manual Figure 2-1 with the annotation lines
removed) and overlays SVG at positions measured on that photo: LED glows (`LEDR_X`, `LEDG_X`, `LED_Y`), the eight
7-segment digits painted into their packages, the LCD glass with every dot, the 18 slide-switch levers, the four
push-buttons, the power switch and SW19. Every part is a `Hotspot`: hover outlines it, click selects it in the
Inspector, keyboard focus works. `parts.tsx` holds the drawing of each part.

## The panels (`components/sim/`)

| Panel | Shows |
|---|---|
| `Inspector` | the selected part: what it is, its live state, its FPGA pins (from the API), a link to its documentation |
| `IoMonitor` | input and output levels as bits and hex, the decoded 7-segment digits, the event log |
| `SourceViewer` | the loaded design's Verilog (from the API, or the bundled copy when the API is unreachable) |
| `VgaMonitor` | the VGA framebuffer on a monitor, or "No signal" |
| `IrRemote` | the remote's buttons (NEC key codes from manual Table 6-3) |

Keyboard (simulator page): `Z X C V` hold KEY3 … KEY0, and the toolbar's Shortcuts button lists the rest.

## Tests

```sh
npm test -w client        # vitest run: client/src/sim/sim.test.ts
```

15 tests: the LCD controller (blank until on, line-2 addressing and clear, CGRAM), the font, 7-segment round trip, and
the test-design model (ALU with 16-bit wrap, display and LED mapping, scanner timing and bounce, chunked = stepped,
heartbeat, LCD title and equation, reset, paused clock, lamp test, VGA picture).

## Limits

- Designs are TypeScript models, not interpreted Verilog. Only designs with a model can run.
- Only the user I/O drawn on the board is live (switches, keys, LEDs, HEX, LCD, VGA, IR). Audio, Ethernet, USB, PS/2,
  RS-232, memory and the expansion headers are documented, not simulated.
- Timing is cycle-accurate for the design's own events, not for analogue behaviour (switch bounce is assumed removed,
  as the board's Schmitt triggers do for the keys).
