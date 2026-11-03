import { ArrowRight, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BallMap, colorOf } from "../components/fpga/BallMap";
import { BoardCrop } from "../components/ui/BoardCrop";
import { Reveal } from "../components/ui/Reveal";
import { useApi, type Pin } from "../lib/api";

interface FpgaInfo {
  partNumber: string;
  process: string;
  coreVoltage: string;
  decode: { code: string; meaning: string }[];
  resources: { name: string; value: string }[];
  configurationSchemes: string[];
  banks: { bank: number; side: string; pins: number; ioStandards: string[]; peripherals: { group: string; pins: number }[] }[];
}

/** Architecture blocks — figures from the Cyclone IV Device Handbook on the System CD. */
const ARCHITECTURE: { title: string; lead: string; points: string[] }[] = [
  {
    title: "Logic elements and LABs",
    lead: "114,480 LEs grouped 16 to a logic array block.",
    points: [
      "Each LE has a 4-input look-up table and a programmable register (D, T, JK or SR).",
      "Register packing lets the LUT and register serve unrelated functions in one LE.",
      "Carry chains run through the LEs of a LAB; Quartus links LABs for chains longer than 16.",
      "Register chains connect adjacent LEs for shift registers without routing.",
    ],
  },
  {
    title: "M9K embedded memory",
    lead: "432 blocks, 3,888 Kbits in total.",
    points: [
      "8,192 data bits per block — 9,216 including parity.",
      "Single-port, simple dual-port, true dual-port, ROM, FIFO and shift-register modes.",
      "Packed mode splits one block into two 4.5K single-port RAMs.",
      "Independent read- and write-enable signals per port.",
    ],
  },
  {
    title: "Embedded multipliers",
    lead: "266 hard 18 × 18 multipliers for DSP.",
    points: [
      "Each block is one 18 × 18 or two 9 × 9 multipliers — up to 532 9 × 9 operations.",
      "Arranged in columns next to the M9K blocks for short data paths.",
      "Quartus cascades blocks automatically for wider products.",
    ],
  },
  {
    title: "Clocks and PLLs",
    lead: "4 general-purpose PLLs and 20 global clock networks.",
    points: [
      "Every PLL generates five outputs through its C[4..0] post-scale counters.",
      "Fine phase shift from any of the VCO's eight phase taps.",
      "On the DE2-115, CLOCK_50, CLOCK2_50, CLOCK3_50 and SMA_CLKIN all reach PLL clock inputs.",
      "PLL4 can drive SMA_CLKOUT off the board.",
    ],
  },
  {
    title: "I/O",
    lead: "8 I/O banks, up to 528 user I/Os and 230 LVDS channels on F780.",
    points: [
      "Each bank has its own VCCIO, so neighbouring banks can run different voltages.",
      "LVDS up to 840 Mbps transmit and 875 Mbps receive.",
      "I/O buffers use 2.5 V transistors yet interface with 2.5, 3.0 and 3.3 V standards.",
      "DDR2 SDRAM interfaces up to 200 MHz.",
    ],
  },
  {
    title: "Configuration",
    lead: "SRAM-based: the configuration is reloaded at every power-up.",
    points: [
      "Schemes: Active Serial, Active Parallel, Passive Serial, Fast Passive Parallel and JTAG.",
      "Uncompressed bitstream ≈ 28.6 Mbit — it fits comfortably in the 64 Mbit EPCS64.",
      "AS supports compressed bitstreams and remote system upgrade.",
      "The DE2-115 uses AS from the EPCS64 at power-up and JTAG through the USB-Blaster.",
    ],
  },
];

/** How the board's jumpers set bank voltages (manual sections 4.7–4.8). */
const BANK_NOTES: Record<number, string> = {
  4: "VCCIO4 set by JP6 — GPIO header JP5 (default 3.3 V).",
  5: "VCCIO5 set by JP7 — HSMC (default 2.5 V).",
  6: "VCCIO6 set by JP7 — HSMC (default 2.5 V).",
};

export function FpgaPage() {
  const info = useApi<FpgaInfo>("/api/fpga");
  const pins = useApi<{ total: number; pins: Pin[] }>("/api/pins");

  return (
    <>
      {/* ---------------------------------------------------------- header */}
      <section className="border-b border-ink-200">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 sm:px-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:py-24">
          <div className="animate-rise">
            <div className="eyebrow">The FPGA</div>
            <h1 className="mt-4 text-[40px] leading-[1.08] font-semibold text-ink-900 sm:text-[56px]">Cyclone IV E EP4CE115F29C7</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-600">
              The programmable heart of the DE2-115. Every switch, LED, display, memory and connector on the board is wired straight to
              one of its pins — the design you load decides what the board does.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[15px]">
              <span>
                <span className="text-ink-500">Process </span>
                <span className="text-ink-900">{info.data?.process ?? "TSMC 60 nm low-k"}</span>
              </span>
              <span>
                <span className="text-ink-500">Core </span>
                <span className="text-ink-900">{info.data?.coreVoltage ?? "1.2 V"}</span>
              </span>
              <span>
                <span className="text-ink-500">Package </span>
                <span className="text-ink-900">780-pin FBGA, 29 × 29 mm</span>
              </span>
            </div>
          </div>
          <div className="animate-rise mx-auto w-full max-w-[600px]" style={{ animationDelay: "120ms" }}>
            <BoardCrop x={470} y={230} w={400} h={300} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------- part number decode */}
      <Section eyebrow="Part number" title="Reading EP4CE115F29C7">
        <div className="grid border-t border-l border-ink-200 sm:grid-cols-5">
          {(info.data?.decode ?? []).map((d) => (
            <div key={d.code} className="border-r border-b border-ink-200 p-6">
              <div className="font-mono text-[32px] font-medium text-brand-500">{d.code}</div>
              <p className="mt-3 text-[15px] text-ink-700">{d.meaning}</p>
            </div>
          ))}
        </div>
        {info.loading && <Loading />}
      </Section>

      {/* --------------------------------------------------------- resources */}
      <section className="bg-ink-50">
        <Section eyebrow="Device resources" title="By the numbers" flush>
          <dl className="grid gap-px bg-ink-200 sm:grid-cols-2 lg:grid-cols-4">
            {(info.data?.resources ?? []).map((r) => (
              <div key={r.name} className="bg-white p-6">
                <dd className="text-[30px] font-semibold text-ink-900">{r.value}</dd>
                <dt className="mt-1 text-[14px] text-ink-500">{r.name}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-ink-500">Source: Cyclone IV Device Handbook, Tables 1-1, 1-3 and 8-2 (DE2-115 System CD).</p>
        </Section>
      </section>

      {/* ------------------------------------------------------ architecture */}
      <Section eyebrow="Architecture" title="What's inside the die">
        <div className="grid gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {ARCHITECTURE.map((a, i) => (
            <article key={a.title} className="border-t-2 border-ink-900 pt-6">
              <div className="font-mono text-[13px] text-ink-400">{String(i + 1).padStart(2, "0")}</div>
              <h3 className="mt-2 text-[22px] font-normal text-ink-900">{a.title}</h3>
              <p className="mt-2 text-[15px] text-brand-600">{a.lead}</p>
              <ul className="mt-4 space-y-2.5">
                {a.points.map((p) => (
                  <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-ink-700">
                    <span className="mt-[9px] h-[5px] w-[5px] shrink-0 bg-brand-500" />
                    {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Section>

      {/* ---------------------------------------------------------- ball map */}
      <section id="banks" className="scroll-mt-32 border-t border-ink-200">
        <Section eyebrow="Package and I/O banks" title="Every ball, mapped to the board">
          <p className="-mt-4 mb-10 max-w-3xl text-lg leading-relaxed text-ink-600">
            The F780 package carries 780 balls on a 1.0 mm pitch. The map below is drawn from the DE2-115 pin assignment file — hover any
            ball to see which board signal it carries.
          </p>
          {pins.data ? <BallMap pins={pins.data.pins} /> : pins.error ? <ApiError /> : <Loading />}
        </Section>
      </section>

      {/* -------------------------------------------------------- bank table */}
      <section className="bg-ink-50">
        <Section eyebrow="I/O banks on the DE2-115" title="Who uses which bank" flush>
          <div className="overflow-x-auto border border-ink-200 bg-white">
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <thead className="font-semibold border-b border-ink-200 text-[12px] text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Bank</th>
                  <th className="px-5 py-3 font-medium">Edge</th>
                  <th className="px-5 py-3 font-medium">Pins used</th>
                  <th className="px-5 py-3 font-medium">I/O standards</th>
                  <th className="px-5 py-3 font-medium">Peripherals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200">
                {(info.data?.banks ?? []).map((b) => (
                  <tr key={b.bank} className="align-top">
                    <td className="px-5 py-4 font-mono text-ink-900">{b.bank}</td>
                    <td className="px-5 py-4 text-ink-700">{b.side}</td>
                    <td className="px-5 py-4 font-mono text-ink-900">{b.pins}</td>
                    <td className="px-5 py-4 text-ink-700">
                      {b.ioStandards.join(", ")}
                      {BANK_NOTES[b.bank] && <div className="mt-1 text-[13px] text-brand-600">{BANK_NOTES[b.bank]}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {b.peripherals.map((p) => (
                          <span key={p.group} className="inline-flex items-center gap-1.5 border border-ink-200 px-2 py-0.5 text-[13px] text-ink-700">
                            <span className="h-2 w-2 rounded-full" style={{ background: colorOf(p.group) }} />
                            {p.group} <span className="font-mono text-ink-400">{p.pins}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </section>

      {/* ----------------------------------------------------- configuration */}
      <Section eyebrow="Configuration on the DE2-115" title="From power-on to CONF_DONE">
        <ol className="grid gap-px bg-ink-200 md:grid-cols-4">
          {[
            ["Power-on", "The 12 V input comes up and the regulators bring the FPGA's core to 1.2 V. Its SRAM configuration cells are empty."],
            ["Active Serial", "With SW19 in RUN, the FPGA reads its bitstream from the EPCS64 serial configuration device."],
            ["CONF_DONE", "Once all ≈ 28.6 Mbit are loaded, the device initialises its registers and enters user mode."],
            ["Reprogram", "Over JTAG (USB-Blaster, .sof) for quick, volatile downloads, or rewrite the EPCS64 in AS mode (.pof)."],
          ].map(([t, d], i) => (
            <li key={t} className="bg-white p-6">
              <div className="font-mono text-[13px] text-brand-500">STEP {i + 1}</div>
              <div className="mt-2 text-[20px] font-normal text-ink-900">{t}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-600">{d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
          <Link to="/simulator?select=fpga" className="link-arrow">
            See it in the simulator <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/docs/configuration" className="link-arrow">
            Configuration guide <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Section>
    </>
  );
}

function Section({ eyebrow, title, children, flush }: { eyebrow: string; title: string; children: ReactNode; flush?: boolean }) {
  return (
    <div className={`container-page ${flush ? "py-20" : "py-20 lg:py-24"}`}>
      <Reveal>
        <div className="eyebrow">{eyebrow}</div>
        <h2 className="mt-3 mb-10 text-[32px] leading-tight font-semibold text-ink-900 sm:text-[40px]">{title}</h2>
      </Reveal>
      <Reveal delay={100}>{children}</Reveal>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center gap-2 py-6 text-ink-500">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading from the SILIQON API…
    </div>
  );
}

function ApiError() {
  return <p className="text-ink-500">The ball map needs the SILIQON API server. Start it with npm run dev.</p>;
}
