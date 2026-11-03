import type { Hd44780 } from "./hd44780";
import type { VgaFramebuffer } from "./vga";

/** CLOCK_50 frequency — the simulator converts wall-clock time into cycles of it. */
export const CLOCK_HZ = 50_000_000;

/** Levels on the FPGA input pins, exactly as the board drives them. */
export interface BoardInputs {
  /** SW[17:0]; bit set = switch UP = logic 1. */
  sw: number;
  /** KEY[3:0]; debounced and active-low, so bit set = released. */
  key: number;
}

/** Levels on the FPGA output pins that the simulator renders. */
export interface BoardOutputs {
  /** LEDR[17:0]; bit set = LED on. */
  ledr: number;
  /** LEDG[8:0]; bit set = LED on. */
  ledg: number;
  /** HEX0..HEX7 raw 7-bit patterns {g,f,e,d,c,b,a}; active low (0 = segment lit). */
  hex: number[];
}

/** One decoded NEC frame from the IR remote (key codes from manual Table 6-3). */
export interface IrFrame {
  keyCode: number;
  /** Button name, for logs. */
  label: string;
}

/**
 * External chips on the board that a design talks to over a bus. They keep
 * their own state, so they survive an FPGA reset just like the real parts.
 */
export interface Peripherals {
  lcd: Hd44780;
  vga: VgaFramebuffer;
}

/**
 * A configured FPGA. Today designs are hand-written TypeScript models that
 * mirror a Verilog source; a Verilog simulation engine can implement the same
 * interface later without any change to the board UI.
 */
export interface DesignInstance {
  /** Advance the design by `cycles` CLOCK_50 cycles with constant inputs. */
  step(inputs: BoardInputs, cycles: number, io: Peripherals): void;
  /** Current output pin levels. */
  outputs(): BoardOutputs;
  /** IR receiver input (IRDA_RXD), already decoded into an NEC frame. */
  onIr?(frame: IrFrame): void;
}

export interface Design {
  id: string;
  name: string;
  /** Top-level Verilog module. */
  topLevel: string;
  /** Bundled Verilog source used when the API is unreachable. */
  fallbackSource: { path: string; content: string }[];
  create(): DesignInstance;
}
