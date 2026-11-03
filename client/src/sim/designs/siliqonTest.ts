import verilogSource from "../../../../designs/siliqon_test/siliqon_test.v?raw";
import { hex7seg } from "../sevenSegment";
import type { BoardInputs, BoardOutputs, Design, DesignInstance, Peripherals } from "../types";

/**
 * Cycle-level TypeScript model of designs/siliqon_test/siliqon_test.v.
 *
 * Counters advance in bulk instead of one clock edge at a time, but every
 * event (scanner tick, heartbeat toggle, LCD byte latch) happens on the same
 * CLOCK_50 cycle as in the Verilog. Keep the two files in sync.
 */

const TICK_DIV = 5_000_000;
const BEAT_DIV = 25_000_000;
const LCD_POWERUP = 1 << 20;
const LCD_SLOT = 1 << 17;
const LCD_EN_FALL = 48;
const LCD_LAST_STEP = 37;

const LINE1 = "SILIQON DE2-115 ";
const OP_SYMBOL = ["+", "-", "*", "^"];
const OP_NAME = ["ADD", "SUB", "MUL", "XOR"];

export interface AluView {
  a: number;
  b: number;
  op: number;
  result: number;
}

export function alu(sw: number): AluView {
  const a = sw & 0xff;
  const b = (sw >> 8) & 0xff;
  const op = (sw >> 16) & 0x3;
  const result = [a + b, a - b, a * b, a ^ b][op] & 0xffff;
  return { a, b, op, result };
}

const hexAscii = (n: number) => (n < 10 ? 0x30 + n : 0x37 + n);

/** LCD character for DDRAM slot `idx` (0-15 line 1, 16-31 line 2). */
export function lcdChar(idx: number, v: AluView): number {
  if (idx < 16) return LINE1.charCodeAt(idx);
  const i = idx - 16;
  const nib = (x: number, n: number) => (x >> (4 * n)) & 0xf;
  switch (i) {
    case 0: return hexAscii(nib(v.a, 1));
    case 1: return hexAscii(nib(v.a, 0));
    case 2: return OP_SYMBOL[v.op].charCodeAt(0);
    case 3: return hexAscii(nib(v.b, 1));
    case 4: return hexAscii(nib(v.b, 0));
    case 5: return 0x3d; // '='
    case 6: return hexAscii(nib(v.result, 3));
    case 7: return hexAscii(nib(v.result, 2));
    case 8: return hexAscii(nib(v.result, 1));
    case 9: return hexAscii(nib(v.result, 0));
    case 11: case 12: case 13: return OP_NAME[v.op].charCodeAt(i - 11);
    default: return 0x20;
  }
}

/** The (RS, byte) the lcd_driver puts on the bus during `step`. */
function lcdBus(step: number, v: AluView): [0 | 1, number] {
  switch (step) {
    case 0: return [0, 0x38];
    case 1: return [0, 0x0c];
    case 2: return [0, 0x01];
    case 3: return [0, 0x06];
    case 4: return [0, 0x80];
    case 21: return [0, 0xc0];
    default: return [1, lcdChar(step < 21 ? step - 5 : step - 6, v)];
  }
}

/** vga_test_pattern colour for active pixel (x, y), as 0xRRGGBB. */
export function vgaPixel(x: number, y: number, bits: number): number {
  if (y < 360) {
    const bar = Math.floor(x / 80);
    const r = bar & 2 ? 0 : 0xc0;
    const g = bar & 4 ? 0 : 0xc0;
    const b = bar & 1 ? 0 : 0xc0;
    return (r << 16) | (g << 8) | b;
  }
  const cellX = x % 40;
  if (y >= 368 && y < 472 && cellX >= 4 && cellX < 36) {
    const cell = Math.floor(x / 40);
    return (bits >> (15 - cell)) & 1 ? 0x00e060 : 0x202028;
  }
  return 0;
}

class SiliqonTestInstance implements DesignInstance {
  private tickCnt = 0;
  private beatCnt = 0;
  private beat = 0;
  private scan = 0b0000_0001;
  private scanDir = 0;

  private lcdWait = 0;
  private lcdReady = false;
  private lcdSlot = 0;
  private lcdStep = 0;

  private paintedBits = -1;
  private lastInputs: BoardInputs = { sw: 0, key: 0xf };

  private reset(): void {
    this.tickCnt = this.beatCnt = this.beat = 0;
    this.scan = 0b0000_0001;
    this.scanDir = 0;
    this.lcdWait = 0;
    this.lcdReady = false;
    this.lcdSlot = this.lcdStep = 0;
  }

  step(inputs: BoardInputs, cycles: number, io: Peripherals): void {
    this.lastInputs = inputs;
    const rstN = inputs.key & 1;
    if (!rstN) {
      // Asynchronous reset holds every register; HS/VS stay high (no sync).
      this.reset();
      io.vga.setSynced(false);
      return;
    }

    const pause = !(inputs.key & 0b0010);
    const fast = !(inputs.key & 0b0100);
    const v = alu(inputs.sw);

    this.runTicks(cycles, fast ? TICK_DIV / 4 : TICK_DIV, pause);

    const beatTotal = this.beatCnt + cycles;
    this.beat ^= Math.floor(beatTotal / BEAT_DIV) & 1;
    this.beatCnt = beatTotal % BEAT_DIV;

    this.runLcd(cycles, v, io);

    io.vga.setSynced(true);
    if (this.paintedBits !== v.result) {
      this.paintedBits = v.result;
      io.vga.paint((x, y) => vgaPixel(x, y, v.result));
    }
  }

  private runTicks(cycles: number, div: number, pause: boolean): void {
    let rem = cycles;
    while (rem > 0) {
      // Edges until the edge where tick_cnt >= div-1 (that edge asserts tick).
      const need = Math.max(div - 1 - this.tickCnt, 0) + 1;
      if (need > rem) {
        this.tickCnt += rem;
        return;
      }
      rem -= need;
      this.tickCnt = 0;
      if (!pause) this.advanceScanner();
    }
  }

  private advanceScanner(): void {
    if (!this.scanDir) {
      if (this.scan & 0x40) this.scanDir = 1;
      this.scan = (this.scan << 1) & 0xff;
    } else {
      if (this.scan & 0x02) this.scanDir = 0;
      this.scan >>= 1;
    }
  }

  private runLcd(cycles: number, v: AluView, io: Peripherals): void {
    let rem = cycles;
    if (!this.lcdReady) {
      const need = LCD_POWERUP - this.lcdWait;
      if (need > rem) {
        this.lcdWait += rem;
        return;
      }
      rem -= need;
      this.lcdReady = true;
    }
    while (rem > 0) {
      const adv = Math.min(rem, LCD_SLOT - this.lcdSlot);
      if (this.lcdSlot < LCD_EN_FALL && this.lcdSlot + adv >= LCD_EN_FALL) {
        const [rs, byte] = lcdBus(this.lcdStep, v);
        io.lcd.write(rs, byte);
      }
      this.lcdSlot += adv;
      rem -= adv;
      if (this.lcdSlot === LCD_SLOT) {
        this.lcdSlot = 0;
        this.lcdStep = this.lcdStep === LCD_LAST_STEP ? 4 : this.lcdStep + 1;
      }
    }
  }

  outputs(): BoardOutputs {
    const { sw, key } = this.lastInputs;
    const lampTest = !(key & 0b1000);
    if (lampTest) {
      return { ledr: 0x3ffff, ledg: 0x1ff, hex: new Array(8).fill(0) };
    }
    const v = alu(sw);
    const nib = (x: number, n: number) => (x >> (4 * n)) & 0xf;
    return {
      ledr: sw & 0x3ffff,
      ledg: (this.beat << 8) | this.scan,
      hex: [
        hex7seg(nib(v.result, 0)),
        hex7seg(nib(v.result, 1)),
        hex7seg(nib(v.result, 2)),
        hex7seg(nib(v.result, 3)),
        hex7seg(nib(v.b, 0)),
        hex7seg(nib(v.b, 1)),
        hex7seg(nib(v.a, 0)),
        hex7seg(nib(v.a, 1)),
      ],
    };
  }
}

export const siliqonTest: Design = {
  id: "siliqon_test",
  name: "SILIQON Test Design",
  topLevel: "siliqon_test",
  fallbackSource: [{ path: "siliqon_test.v", content: verilogSource }],
  create: () => new SiliqonTestInstance(),
};
