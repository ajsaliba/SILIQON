export interface Pin {
  /** Top-level signal name as used in a Quartus project, e.g. `SW[3]`. */
  signal: string;
  direction: "Input" | "Output" | "Bidir";
  /** FPGA ball location, e.g. `PIN_AD27`. */
  location: string;
  bank: number | null;
  vrefGroup: string;
  ioStandard: string;
  /** Board peripheral the pin belongs to, derived from the signal prefix. */
  group: string;
}

/** Signal-prefix → peripheral group, checked in order (first match wins). */
const GROUPS: Array<[RegExp, string]> = [
  [/^CLOCK|^SMA_CLK|^ENETCLK/, "Clocks"],
  [/^SW\[/, "Slide Switches"],
  [/^KEY\[/, "Push-buttons"],
  [/^LEDR|^LEDG/, "LEDs"],
  [/^HEX\d/, "7-Segment Displays"],
  [/^LCD_/, "LCD Module"],
  [/^VGA_/, "VGA"],
  [/^AUD_|^I2C_/, "Audio CODEC / I2C"],
  [/^UART_/, "RS-232"],
  [/^PS2_/, "PS/2"],
  [/^ENET/, "Ethernet"],
  [/^TD_/, "TV Decoder"],
  [/^OTG_/, "USB (ISP1362)"],
  [/^IRDA/, "IR Receiver"],
  [/^SRAM_/, "SRAM"],
  [/^DRAM_/, "SDRAM"],
  [/^FL_/, "Flash"],
  [/^EEP_/, "EEPROM"],
  [/^SD_/, "SD Card"],
  [/^GPIO/, "GPIO Expansion (JP5)"],
  [/^EX_IO/, "14-pin GPIO (JP4)"],
  [/^HSMC/, "HSMC"],
];

function groupOf(signal: string): string {
  return GROUPS.find(([re]) => re.test(signal))?.[1] ?? "Other";
}

/** Natural ordering so `SW[2]` sorts before `SW[10]`. */
function compareSignals(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true });
}

/** Parses DE2_115_pin_assignments.csv (Quartus export) into pins sorted by group, then signal. */
export function parsePins(csv: string): Pin[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim() !== "" && !l.startsWith("#"));

  // First non-comment line is the Quartus header row.
  return lines
    .slice(1)
    .map((line) => line.split(","))
    .filter((cols) => cols[0] && cols[2]?.startsWith("PIN_"))
    .map(([signal, direction, location, bank, vref, ioStandard]) => ({
      signal: signal.trim(),
      direction: direction.trim() as Pin["direction"],
      location: location.trim(),
      bank: bank ? Number(bank) : null,
      vrefGroup: vref?.trim() ?? "",
      ioStandard: ioStandard?.trim() ?? "",
      group: groupOf(signal.trim()),
    }))
    .sort((a, b) => a.group.localeCompare(b.group) || compareSignals(a.signal, b.signal));
}
