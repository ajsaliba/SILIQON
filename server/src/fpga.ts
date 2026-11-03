import type { Pin } from "./pins.js";

/**
 * EP4CE115F29C7 facts from the Cyclone IV Device Handbook (DE2-115 System CD,
 * DE2_115_datasheets/Cyclone IV): Tables 1-1, 1-3, 1-6 and 8-2, chapters 2-5 and 8.
 */
export const device = {
  partNumber: "EP4CE115F29C7",
  family: "Cyclone IV E",
  process: "TSMC 60 nm low-k",
  coreVoltage: "1.2 V",
  decode: [
    { code: "EP4C", meaning: "Cyclone IV family" },
    { code: "E", meaning: "E variant — lowest power, no transceivers" },
    { code: "115", meaning: "~115K logic elements (114,480)" },
    { code: "F29", meaning: "FineLine BGA, 780 pins, 29 × 29 mm, 1.0 mm pitch" },
    { code: "C7", meaning: "Commercial temperature (0–85 °C junction), speed grade 7" },
  ],
  resources: [
    { name: "Logic elements (LEs)", value: "114,480" },
    { name: "Logic array blocks (16 LEs each)", value: "7,155" },
    { name: "M9K memory blocks", value: "432" },
    { name: "Embedded memory", value: "3,888 Kbits" },
    { name: "Embedded 18 × 18 multipliers", value: "266" },
    { name: "General-purpose PLLs", value: "4" },
    { name: "Global clock networks", value: "20" },
    { name: "User I/O banks", value: "8" },
    { name: "Maximum user I/O (F780)", value: "528" },
    { name: "LVDS channels (F780)", value: "230" },
    { name: "Uncompressed bitstream (.rbf)", value: "≈ 28.6 Mbit" },
    { name: "Core voltage (C7 speed grade)", value: "1.2 V" },
  ],
  configurationSchemes: ["Active Serial (AS)", "Active Parallel (AP)", "Passive Serial (PS)", "Fast Passive Parallel (FPP)", "JTAG"],
} as const;

/** Cyclone IV E I/O bank placement around the die (handbook chapter 6). */
const BANK_SIDE: Record<number, string> = {
  1: "Left", 2: "Left", 3: "Bottom", 4: "Bottom", 5: "Right", 6: "Right", 7: "Top", 8: "Top",
};

export interface BankSummary {
  bank: number;
  side: string;
  pins: number;
  ioStandards: string[];
  peripherals: { group: string; pins: number }[];
}

/** Per-bank usage on the DE2-115, computed from the System CD pin assignments. */
export function summarizeBanks(pins: Pin[]): BankSummary[] {
  const banks = new Map<number, Pin[]>();
  for (const p of pins) {
    if (p.bank == null) continue;
    banks.set(p.bank, [...(banks.get(p.bank) ?? []), p]);
  }
  return [...banks.entries()]
    .sort(([a], [b]) => a - b)
    .map(([bank, list]) => {
      const groups = new Map<string, number>();
      for (const p of list) groups.set(p.group, (groups.get(p.group) ?? 0) + 1);
      return {
        bank,
        side: BANK_SIDE[bank] ?? "—",
        pins: list.length,
        ioStandards: [...new Set(list.map((p) => p.ioStandard))].sort(),
        peripherals: [...groups].map(([group, n]) => ({ group, pins: n })).sort((a, b) => b.pins - a.pins),
      };
    });
}
