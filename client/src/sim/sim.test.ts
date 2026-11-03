import { describe, expect, it } from "vitest";
import { alu, siliqonTest, vgaPixel } from "./designs/siliqonTest";
import { glyphRows } from "./font5x8";
import { Hd44780 } from "./hd44780";
import { decodeSeg, hex7seg } from "./sevenSegment";
import { CLOCK_HZ, type BoardInputs } from "./types";
import { VgaFramebuffer } from "./vga";

const RELEASED = 0xf;
const sw = (a: number, b: number, op: number) => (op << 16) | (b << 8) | a;
const io = () => ({ lcd: new Hd44780(), vga: new VgaFramebuffer() });

describe("Hd44780", () => {
  it("stays blank until the display is switched on", () => {
    const lcd = new Hd44780();
    lcd.write(1, 0x41);
    expect(lcd.text()[0].trim()).toBe("");
    lcd.write(0, 0x38);
    lcd.write(0, 0x0c);
    expect(lcd.text()[0]).toBe("A" + " ".repeat(15));
  });

  it("addresses line 2 at 0x40 and clears", () => {
    const lcd = new Hd44780();
    [0x38, 0x0c, 0x01, 0x06, 0xc0].forEach((b) => lcd.write(0, b));
    [..."HI"].forEach((c) => lcd.write(1, c.charCodeAt(0)));
    expect(lcd.text()[1].startsWith("HI")).toBe(true);
    lcd.write(0, 0x01);
    expect(lcd.text()[1].trim()).toBe("");
  });

  it("renders custom CGRAM characters", () => {
    const lcd = new Hd44780();
    lcd.write(0, 0x40);
    for (let r = 0; r < 8; r++) lcd.write(1, r % 2 ? 0x1f : 0x00);
    expect(glyphRows(0, lcd.cgram)).toEqual([0, 31, 0, 31, 0, 31, 0, 31]);
  });
});

describe("font", () => {
  it("draws 'A' with a pointed top and a crossbar", () => {
    const rows = glyphRows(0x41, new Uint8Array(64));
    expect(rows[0]).toBe(0b01110);
    expect(rows[4]).toBe(0b11111);
    expect(rows[7]).toBe(0);
  });
});

describe("seven segment", () => {
  it("round-trips every hex digit", () => {
    for (let d = 0; d < 16; d++) expect(decodeSeg(hex7seg(d))).toBe(d.toString(16).toUpperCase());
  });
});

describe("siliqon_test model", () => {
  it("computes the ALU like the Verilog (16-bit wrap)", () => {
    expect(alu(sw(0x1f, 0x0a, 0)).result).toBe(0x0029);
    expect(alu(sw(0x05, 0x0a, 1)).result).toBe(0xfffb);
    expect(alu(sw(0xff, 0xff, 2)).result).toBe(0xfe01);
    expect(alu(sw(0xf0, 0x3c, 3)).result).toBe(0x00cc);
  });

  it("shows A, B and the result on the 7-segment displays and mirrors SW on LEDR", () => {
    const inst = siliqonTest.create();
    const inputs: BoardInputs = { sw: sw(0x1f, 0x0a, 0), key: RELEASED };
    inst.step(inputs, 1, io());
    const out = inst.outputs();
    expect(out.hex.map(decodeSeg).reverse().join("")).toBe("1F0A0029");
    expect(out.ledr).toBe(inputs.sw);
  });

  it("moves the scanner every 5,000,000 cycles and bounces at LEDG7", () => {
    const inst = siliqonTest.create();
    const p = io();
    const inputs = { sw: 0, key: RELEASED };
    inst.step(inputs, 4_999_999, p);
    expect(inst.outputs().ledg & 0xff).toBe(0b1);
    inst.step(inputs, 1, p);
    expect(inst.outputs().ledg & 0xff).toBe(0b10);
    inst.step(inputs, 5_000_000 * 6, p); // reaches LEDG7
    expect(inst.outputs().ledg & 0xff).toBe(0x80);
    inst.step(inputs, 5_000_000, p); // and comes back
    expect(inst.outputs().ledg & 0xff).toBe(0x40);
  });

  it("produces the same state whether stepped in one chunk or many", () => {
    const a = siliqonTest.create();
    const b = siliqonTest.create();
    const pa = io();
    const pb = io();
    const inputs = { sw: sw(0x12, 0x34, 2), key: RELEASED };
    a.step(inputs, CLOCK_HZ * 3, pa);
    for (let i = 0; i < 300; i++) b.step(inputs, CLOCK_HZ / 100, pb);
    expect(a.outputs()).toEqual(b.outputs());
    expect(pa.lcd.text()).toEqual(pb.lcd.text());
  });

  it("toggles the heartbeat on LEDG8 once per second", () => {
    const inst = siliqonTest.create();
    const p = io();
    const inputs = { sw: 0, key: RELEASED };
    inst.step(inputs, 25_000_000, p);
    expect(inst.outputs().ledg >> 8).toBe(1);
    inst.step(inputs, 25_000_000, p);
    expect(inst.outputs().ledg >> 8).toBe(0);
  });

  it("initialises the LCD and writes the title and equation", () => {
    const inst = siliqonTest.create();
    const p = io();
    inst.step({ sw: sw(0x1f, 0x0a, 0), key: RELEASED }, CLOCK_HZ / 2, p);
    expect(p.lcd.text()).toEqual(["SILIQON DE2-115 ", "1F+0A=0029 ADD  "]);
    inst.step({ sw: sw(0xff, 0xff, 2), key: RELEASED }, CLOCK_HZ / 2, p);
    expect(p.lcd.text()[1]).toBe("FF*FF=FE01 MUL  ");
  });

  it("holds everything in reset while KEY0 is pressed and drops VGA sync", () => {
    const inst = siliqonTest.create();
    const p = io();
    inst.step({ sw: 0, key: RELEASED }, CLOCK_HZ, p);
    expect(p.vga.synced).toBe(true);
    inst.step({ sw: 0, key: 0b1110 }, CLOCK_HZ, p);
    expect(p.vga.synced).toBe(false);
    expect(inst.outputs().ledg).toBe(0b1);
  });

  it("updates combinational outputs with zero clock cycles (paused clock)", () => {
    const inst = siliqonTest.create();
    const p = io();
    inst.step({ sw: 0, key: RELEASED }, 1000, p);
    inst.step({ sw: 0x2a, key: 0b0111 }, 0, p);
    expect(inst.outputs().ledr).toBe(0x3ffff);
    inst.step({ sw: 0x2a, key: RELEASED }, 0, p);
    expect(inst.outputs().ledr).toBe(0x2a);
  });

  it("lights everything during the KEY3 lamp test", () => {
    const inst = siliqonTest.create();
    inst.step({ sw: 0, key: 0b0111 }, 1, io());
    const out = inst.outputs();
    expect(out.ledr).toBe(0x3ffff);
    expect(out.ledg).toBe(0x1ff);
    expect(out.hex.every((h) => h === 0)).toBe(true);
  });

  it("draws colour bars and result cells on VGA", () => {
    expect(vgaPixel(10, 10, 0)).toBe(0xc0c0c0); // white bar
    expect(vgaPixel(90, 10, 0)).toBe(0xc0c000); // yellow
    expect(vgaPixel(600, 10, 0)).toBe(0x000000); // black
    expect(vgaPixel(10, 400, 0x8000)).toBe(0x00e060); // MSB cell lit
    expect(vgaPixel(50, 400, 0x8000)).toBe(0x202028); // next cell dark
    expect(vgaPixel(1, 400, 0x8000)).toBe(0); // gap between cells
  });
});
