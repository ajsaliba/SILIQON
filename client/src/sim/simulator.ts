import { siliqonTest } from "./designs/siliqonTest";
import { Hd44780 } from "./hd44780";
import { SEG_BLANK } from "./sevenSegment";
import { CLOCK_HZ, type BoardInputs, type BoardOutputs, type Design, type DesignInstance, type IrFrame } from "./types";
import { VgaFramebuffer } from "./vga";

/**
 * off          – no power
 * configuring  – FPGA is loading a bitstream (from EPCS64 or JTAG)
 * running      – user design is active
 * unconfigured – powered, but the FPGA holds no design (e.g. SW19 in PROG at power-up)
 */
export type PowerState = "off" | "configuring" | "running" | "unconfigured";
export type RunProg = "RUN" | "PROG";

export interface SimEvent {
  id: number;
  /** Simulated time in milliseconds since power-on. */
  at: number;
  level: "info" | "ok" | "warn";
  message: string;
}

export interface SimSnapshot {
  power: PowerState;
  runProg: RunProg;
  paused: boolean;
  speed: number;
  inputs: BoardInputs;
  outputs: BoardOutputs;
  lcd: { rows: [number[], number[]]; cgram: Uint8Array; on: boolean; version: number };
  vga: { synced: boolean; version: number };
  /** Simulated time since power-on, ms. */
  timeMs: number;
  cycles: number;
  /** IR receiver output is active (a frame is being received). */
  irActive: boolean;
  lastIr: IrFrame | null;
  design: { id: string; name: string; topLevel: string };
  epcsDesign: string | null;
  events: SimEvent[];
}

const DARK: BoardOutputs = { ledr: 0, ledg: 0, hex: new Array(8).fill(SEG_BLANK) };
/** Time the Cyclone IV takes to load its bitstream in this simulation, ms. */
const CONFIG_TIME_MS = 450;
/** Rough length of an NEC frame (lead code + 32 bits + end), ms. */
const IR_FRAME_MS = 68;
const MAX_EVENTS = 80;

export class Simulator {
  readonly lcd = new Hd44780();
  readonly vga = new VgaFramebuffer();

  private design: Design = siliqonTest;
  /** Design stored in the EPCS64 — the board ships with the SILIQON test design. */
  private epcs: Design | null = siliqonTest;
  private instance: DesignInstance | null = null;

  private power: PowerState = "off";
  private runProg: RunProg = "RUN";
  private paused = false;
  private speed = 1;
  private inputs: BoardInputs = { sw: 0, key: 0xf };

  private cycles = 0;
  private configLeftMs = 0;
  private pendingDesign: Design | null = null;
  private irUntilMs = -1;
  private lastIr: IrFrame | null = null;
  private events: SimEvent[] = [];
  private eventId = 0;

  private snapshot: SimSnapshot;
  private listeners = new Set<() => void>();
  private raf = 0;
  private lastFrame = 0;
  private lastPublish = 0;
  private dirty = true;

  constructor() {
    this.snapshot = this.buildSnapshot();
  }

  // ---------------------------------------------------------------- lifecycle

  start(): void {
    if (this.raf) return;
    this.lastFrame = performance.now();
    const loop = (now: number) => {
      this.frame(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): SimSnapshot => this.snapshot;

  // ---------------------------------------------------------------- board controls

  togglePower(): void {
    if (this.power === "off") this.powerOn();
    else this.powerOff();
  }

  powerOn(): void {
    if (this.power !== "off") return;
    this.cycles = 0;
    this.events = [];
    this.log("info", "12 V applied — board powered on");
    if (this.runProg === "PROG") {
      this.power = "unconfigured";
      this.log("warn", "SW19 is in PROG: the FPGA is not configured from the EPCS64 (AS programming mode)");
    } else if (!this.epcs) {
      this.power = "unconfigured";
      this.log("warn", "EPCS64 is empty — program the FPGA over JTAG");
    } else {
      this.beginConfiguration(this.epcs, "EPCS64 (Active Serial)");
    }
    this.touch();
  }

  powerOff(): void {
    if (this.power === "off") return;
    this.power = "off";
    this.instance = null;
    this.lcd.powerOff();
    this.vga.setSynced(false);
    this.irUntilMs = -1;
    this.log("info", "Board powered off");
    this.touch();
  }

  /** Quartus Programmer over JTAG: volatile, only with SW19 in RUN. */
  programJtag(): boolean {
    if (this.power === "off" || this.runProg !== "RUN") return false;
    this.beginConfiguration(this.design, "JTAG (USB-Blaster)");
    this.touch();
    return true;
  }

  /** Quartus Programmer in AS mode: writes the .pof into the EPCS64, only with SW19 in PROG. */
  programEpcs(): boolean {
    if (this.power === "off" || this.runProg !== "PROG") return false;
    this.epcs = this.design;
    this.log("ok", `EPCS64 programmed with ${this.design.topLevel}.pof — set SW19 to RUN and power-cycle to load it`);
    this.touch();
    return true;
  }

  setRunProg(mode: RunProg): void {
    if (this.runProg === mode) return;
    this.runProg = mode;
    this.log("info", `SW19 set to ${mode}`);
    this.touch();
  }

  setSwitch(index: number, up: boolean): void {
    const mask = 1 << index;
    this.inputs = { ...this.inputs, sw: up ? this.inputs.sw | mask : this.inputs.sw & ~mask };
    this.touch();
  }

  toggleSwitch(index: number): void {
    this.setSwitch(index, !(this.inputs.sw & (1 << index)));
  }

  setAllSwitches(value: number): void {
    this.inputs = { ...this.inputs, sw: value & 0x3ffff };
    this.touch();
  }

  /** Push-buttons read 0 while pressed (active low, Schmitt-trigger debounced). */
  setKey(index: number, pressed: boolean): void {
    const mask = 1 << index;
    const key = pressed ? this.inputs.key & ~mask : this.inputs.key | mask;
    if (key === this.inputs.key) return;
    this.inputs = { ...this.inputs, key };
    this.touch();
  }

  sendIr(frame: IrFrame): void {
    if (this.power === "off") return;
    this.irUntilMs = this.timeMs() + IR_FRAME_MS;
    this.lastIr = frame;
    this.instance?.onIr?.(frame);
    this.log("info", `IR "${frame.label}" received — key code 0x${frame.keyCode.toString(16).toUpperCase().padStart(2, "0")}`);
    this.touch();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.touch();
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    this.touch();
  }

  /** Hard reset: like pulling nCONFIG — the FPGA reloads its configuration. */
  reconfigure(): void {
    if (this.power === "off") return;
    if (this.runProg === "RUN" && this.epcs) this.beginConfiguration(this.epcs, "EPCS64 (Active Serial)");
    this.touch();
  }

  // ---------------------------------------------------------------- internals

  private beginConfiguration(design: Design, source: string): void {
    this.power = "configuring";
    this.instance = null;
    this.configLeftMs = CONFIG_TIME_MS;
    this.vga.setSynced(false);
    this.log("info", `Configuring Cyclone IV E from ${source}…`);
    this.pendingDesign = design;
  }

  private timeMs(): number {
    return (this.cycles / CLOCK_HZ) * 1000;
  }

  private log(level: SimEvent["level"], message: string): void {
    this.events = [{ id: ++this.eventId, at: this.timeMs(), level, message }, ...this.events].slice(0, MAX_EVENTS);
  }

  private touch(): void {
    this.dirty = true;
  }

  private frame(now: number): void {
    // Clamp long gaps (background tab) so the simulation doesn't jump.
    const dtMs = Math.min(now - this.lastFrame, 100);
    this.lastFrame = now;

    if (this.power === "running" && this.paused && this.instance) {
      // Clock stopped: no edges, but combinational paths (e.g. LEDR = SW) still follow the inputs.
      this.instance.step(this.inputs, 0, { lcd: this.lcd, vga: this.vga });
    } else if (this.power !== "off" && !this.paused) {
      const simMs = dtMs * this.speed;
      const cycles = Math.round((simMs / 1000) * CLOCK_HZ);
      this.cycles += cycles;

      if (this.power === "configuring") {
        this.configLeftMs -= simMs;
        if (this.configLeftMs <= 0 && this.pendingDesign) {
          this.design = this.pendingDesign;
          this.pendingDesign = null;
          this.instance = this.design.create();
          this.power = "running";
          this.log("ok", `CONF_DONE — ${this.design.topLevel} is running`);
        }
        this.dirty = true;
      } else if (this.power === "running" && this.instance) {
        this.instance.step(this.inputs, cycles, { lcd: this.lcd, vga: this.vga });
      }
    }

    const prev = this.snapshot;
    const next = this.buildSnapshot();
    const changed =
      this.dirty ||
      next.irActive !== prev.irActive ||
      next.lcd.version !== prev.lcd.version ||
      next.vga.version !== prev.vga.version ||
      next.outputs.ledr !== prev.outputs.ledr ||
      next.outputs.ledg !== prev.outputs.ledg ||
      next.outputs.hex.some((h, i) => h !== prev.outputs.hex[i]);

    // Re-publish at least 4x per second so time readouts stay current.
    if (changed || now - this.lastPublish > 250) {
      this.dirty = false;
      this.lastPublish = now;
      this.snapshot = next;
      for (const fn of this.listeners) fn();
    }
  }

  private buildSnapshot(): SimSnapshot {
    const running = this.power === "running" && this.instance;
    const timeMs = this.timeMs();
    return {
      power: this.power,
      runProg: this.runProg,
      paused: this.paused,
      speed: this.speed,
      inputs: this.inputs,
      outputs: running ? this.instance!.outputs() : DARK,
      lcd: {
        rows: [this.lcd.visibleRow(0), this.lcd.visibleRow(1)],
        cgram: this.lcd.cgram,
        on: this.power !== "off" && this.lcd.displayOn,
        version: this.lcd.version,
      },
      vga: { synced: this.power === "running" && this.vga.synced, version: this.vga.version },
      timeMs,
      cycles: this.cycles,
      irActive: this.power !== "off" && timeMs < this.irUntilMs,
      lastIr: this.lastIr,
      design: { id: this.design.id, name: this.design.name, topLevel: this.design.topLevel },
      epcsDesign: this.epcs?.topLevel ?? null,
      events: this.events,
    };
  }
}

/** One board per browser tab, shared by every page. */
export const simulator = new Simulator();
