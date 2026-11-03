import { Link } from "react-router-dom";

/** Manual Figure 2-3 as an HTML diagram: peripherals around the FPGA with pin counts. */
const SIDES: { title: string; items: [string, string, string][] }[] = [
  {
    title: "Configuration & host",
    items: [
      ["USB-Blaster", "FT245 + MAX II EPM240", "configuration"],
      ["EPCS64", "AS configuration", "configuration"],
      ["USB host/device", "ISP1362 / CY7C67200", "usb"],
      ["Power", "12 V → 1.2–5 V", "power-up"],
    ],
  },
  {
    title: "Audio & video",
    items: [
      ["Audio CODEC", "WM8731 · X6", "audio"],
      ["TV decoder", "ADV7180 · X12", "tv-decoder"],
      ["VGA DAC", "ADV7123 · X29", "vga"],
      ["I2C EEPROM", "24LC32 · X2", "memory"],
    ],
  },
  {
    title: "Communication",
    items: [
      ["Ethernet ×2", "88E1111 · X23", "ethernet"],
      ["RS-232", "ZT3232 · X4", "rs232"],
      ["PS/2", "X4", "ps2"],
      ["IR receiver", "IRM · X1", "ir"],
    ],
  },
  {
    title: "Expansion & clocks",
    items: [
      ["HSMC", "X82 · adj. voltage", "hsmc"],
      ["GPIO JP5", "X36 · adj. voltage", "gpio"],
      ["EX_IO JP4", "X7", "gpio"],
      ["Clocks", "50 MHz ×3 · SMA", "clocks"],
    ],
  },
  {
    title: "Memory",
    items: [
      ["SDRAM ×2", "X57", "memory"],
      ["SRAM", "X41", "memory"],
      ["Flash", "X37", "memory"],
      ["SD card", "X7", "memory"],
    ],
  },
  {
    title: "User I/O",
    items: [
      ["LCD 16x2", "X13", "lcd"],
      ["7-segment ×8", "X56", "seven-segment"],
      ["LEDs", "X27", "leds"],
      ["Switches / keys", "X18 / X4", "switches"],
    ],
  },
];

export function BlockDiagram() {
  return (
    <div className="my-8 grid items-center gap-6 lg:grid-cols-[1fr_190px_1fr]">
      <Column groups={SIDES.slice(0, 3)} />
      <div className="order-first grid place-items-center lg:order-none">
        <Link to="/fpga" className="grid aspect-square w-44 place-items-center bg-night text-center text-white transition-colors hover:bg-brand-600">
          <div>
            <div className="text-[19px] font-normal">Cyclone IV E</div>
            <div className="mt-1 font-mono text-[11px] text-white/70">EP4CE115F29C7</div>
            <div className="font-semibold mt-3 text-[12px] text-brand-400">All I/O routed here</div>
          </div>
        </Link>
      </div>
      <Column groups={SIDES.slice(3)} />
    </div>
  );
}

function Column({ groups }: { groups: typeof SIDES }) {
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <div className="mb-2 text-[12px] font-semibold text-ink-900">{g.title}</div>
          <div className="grid grid-cols-2 gap-px bg-ink-200">
            {g.items.map(([name, detail, doc]) => (
              <Link key={name} to={`/docs/${doc}`} className="bg-white px-3 py-2.5 transition-colors hover:bg-brand-50">
                <div className="text-[15px] text-ink-900">{name}</div>
                <div className="font-mono text-[11px] text-ink-500">{detail}</div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
