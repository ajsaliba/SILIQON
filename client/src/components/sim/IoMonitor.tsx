import { decodeSeg } from "../../sim/sevenSegment";
import type { SimSnapshot } from "../../sim/simulator";

const bin = (v: number, w: number) => v.toString(2).padStart(w, "0");
const hex = (v: number, w: number) => v.toString(16).toUpperCase().padStart(w, "0");

function Bits({ value, width, onColor }: { value: number; width: number; onColor: string }) {
  return (
    <span className="inline-flex gap-[3px]">
      {Array.from({ length: width }, (_, k) => {
        const i = width - 1 - k;
        const on = (value >> i) & 1;
        return (
          <span key={i} title={`[${i}] = ${on}`} className={`h-3 w-2 ${on ? onColor : "bg-ink-200"} ${i % 4 === 0 && i ? "mr-1" : ""}`} />
        );
      })}
    </span>
  );
}

/** Live view of every pin the simulator models, plus the board event log. */
export function IoMonitor({ snap }: { snap: SimSnapshot }) {
  const { inputs, outputs } = snap;
  const seconds = snap.timeMs / 1000;

  const rows: { name: string; dir: "in" | "out"; bits: React.ReactNode; value: string }[] = [
    { name: "SW[17:0]", dir: "in", bits: <Bits value={inputs.sw} width={18} onColor="bg-ink-900" />, value: `0x${hex(inputs.sw, 5)}` },
    { name: "KEY[3:0]", dir: "in", bits: <Bits value={inputs.key} width={4} onColor="bg-brand-500" />, value: bin(inputs.key, 4) },
    { name: "LEDR[17:0]", dir: "out", bits: <Bits value={outputs.ledr} width={18} onColor="bg-red-500" />, value: `0x${hex(outputs.ledr, 5)}` },
    { name: "LEDG[8:0]", dir: "out", bits: <Bits value={outputs.ledg} width={9} onColor="bg-emerald-500" />, value: `0x${hex(outputs.ledg, 3)}` },
  ];

  const tag = (dir: "in" | "out") => (
    <span className={`mr-2 font-sans text-[10px] font-medium tracking-[0.12em] ${dir === "in" ? "text-brand-500" : "text-[#b4540a]"}`}>
      {dir === "in" ? "IN" : "OUT"}
    </span>
  );

  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-3 gap-px bg-ink-200">
        <Stat label="Sim time" value={`${seconds.toFixed(2)} s`} />
        <Stat label="CLOCK_50" value={`${(snap.cycles / 1e6).toFixed(1)} M`} />
        <Stat label="Speed" value={snap.paused ? "paused" : `${snap.speed}x`} />
      </div>

      <table className="w-full font-mono text-[12.5px]">
        <tbody className="divide-y divide-ink-100">
          {rows.map((r) => (
            <tr key={r.name}>
              <td className="py-2 pr-2 whitespace-nowrap text-ink-900">
                {tag(r.dir)}
                {r.name}
              </td>
              <td className="py-2">{r.bits}</td>
              <td className="py-2 pl-2 text-right text-ink-500">{r.value}</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 pr-2 text-ink-900">
              {tag("out")}HEX7..0
            </td>
            <td colSpan={2} className="py-2 text-right tracking-[0.35em] text-red-600">
              {outputs.hex.map(decodeSeg).reverse().join("")}
            </td>
          </tr>
          <tr>
            <td className="py-2 pr-2 align-top text-ink-900">
              {tag("out")}LCD
            </td>
            <td colSpan={2} className="py-2 text-right whitespace-pre text-[#4b6b2a]">
              {snap.lcd.on
                ? snap.lcd.rows.map((r) => r.map((c) => (c >= 0x20 && c < 0x7f ? String.fromCharCode(c) : "·")).join("")).join("\n")
                : "— display off —"}
            </td>
          </tr>
          <tr>
            <td className="py-2 pr-2 text-ink-900">
              {tag("out")}VGA
            </td>
            <td colSpan={2} className="py-2 text-right text-ink-500">
              {snap.vga.synced ? "640x480 @ 60 Hz" : "no sync"}
            </td>
          </tr>
        </tbody>
      </table>

      <div>
        <div className="mb-3 text-[12px] font-semibold text-ink-900">Event log</div>
        <ol className="max-h-60 space-y-1.5 overflow-auto border border-ink-200 bg-ink-50 p-3 font-mono text-[12px]">
          {snap.events.length === 0 && <li className="text-ink-400">Power the board on to start.</li>}
          {snap.events.map((e) => (
            <li key={e.id} className="flex gap-3">
              <span className="shrink-0 text-ink-400">{(e.at / 1000).toFixed(3)}s</span>
              <span className={e.level === "ok" ? "text-emerald-700" : e.level === "warn" ? "text-amber-700" : "text-ink-700"}>{e.message}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-3 py-3">
      <div className="font-semibold text-[12px] text-ink-500">{label}</div>
      <div className="mt-1 font-mono text-[15px] text-ink-900">{value}</div>
    </div>
  );
}
