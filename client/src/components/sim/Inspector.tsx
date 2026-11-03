import { ArrowRight, MousePointerClick } from "lucide-react";
import { Link } from "react-router-dom";
import { componentById } from "../../data/components";
import { pinsUrl, useApi, type Pin } from "../../lib/api";
import type { SimSnapshot } from "../../sim/simulator";
import { PinTable } from "../ui/PinTable";

/** Details for whichever part of the board the user clicked. */
export function Inspector({ id, snap }: { id: string | null; snap: SimSnapshot }) {
  const comp = id ? componentById.get(id) : undefined;
  const pins = useApi<{ total: number; pins: Pin[] }>(comp?.pinGroup ? pinsUrl(comp.pinGroup) : null);

  if (!comp) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
        <MousePointerClick className="h-8 w-8 text-brand-500" />
        <p className="text-[17px] text-ink-900">Click any part of the board to inspect it.</p>
        <p className="max-w-xs text-[14px] text-ink-500">
          Every chip and connector links to its documentation and FPGA pins. Switches, push-buttons, the power switch and SW19 respond
          like the real hardware.
        </p>
      </div>
    );
  }

  const live = liveState(comp.id, snap);

  return (
    <div className="space-y-6 p-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="meta">{comp.part ?? "DE2-115"}</div>
          {comp.simulated && <span className="chip border-brand-100 bg-brand-50 text-brand-600">Simulated</span>}
        </div>
        <h3 className="mt-2 text-[24px] leading-tight font-semibold text-ink-900">{comp.name}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-700">{comp.summary}</p>
      </div>

      {live && (
        <div className="border-l-2 border-brand-500 bg-ink-50 px-4 py-3">
          <div className="text-[12px] font-semibold text-ink-500">Live state</div>
          <div className="mt-1.5 font-code text-[13px] leading-relaxed whitespace-pre-wrap text-ink-900">{live}</div>
        </div>
      )}

      {comp.facts && (
        <ul className="space-y-2">
          {comp.facts.map((f) => (
            <li key={f} className="flex gap-3 text-[15px] text-ink-700">
              <span className="mt-[9px] h-[5px] w-[5px] shrink-0 bg-brand-500" />
              {f}
            </li>
          ))}
        </ul>
      )}

      {comp.interaction && (
        <p className="border border-ink-200 p-4 text-[14px] text-ink-600">
          <span className="font-medium text-ink-900">How to use: </span>
          {comp.interaction}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <Link to={`/docs/${comp.docs}`} className="link-arrow">
          Read the documentation <ArrowRight className="h-4 w-4" />
        </Link>
        {comp.id === "fpga" && (
          <Link to="/fpga" className="link-arrow">
            Explore the Cyclone IV E <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {comp.pinGroup && (
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <div className="text-[12px] font-semibold text-ink-900">FPGA pins</div>
            <span className="font-mono text-[12px] text-ink-500">{comp.pinGroup}</span>
          </div>
          <PinTable state={pins} compact limit={24} moreHref={`/docs/pins?group=${encodeURIComponent(comp.pinGroup)}`} />
        </div>
      )}
    </div>
  );
}

const bin = (v: number, w: number) => v.toString(2).padStart(w, "0");
const hex = (v: number, w: number) => "0x" + v.toString(16).toUpperCase().padStart(w, "0");

function liveState(id: string, s: SimSnapshot): string | null {
  switch (id) {
    case "power":
      return `Power: ${s.power === "off" ? "OFF" : "ON"} · FPGA ${s.power}`;
    case "runprog":
      return `SW19 = ${s.runProg}`;
    case "epcs64":
      return `Contains: ${s.epcsDesign ? `${s.epcsDesign}.pof` : "nothing (erased)"}`;
    case "fpga":
      return `State: ${s.power}\nDesign: ${s.power === "running" ? s.design.topLevel : "—"}\nEPCS64: ${s.epcsDesign ?? "empty"}.pof`;
    case "sw":
      return `SW[17:0] = ${bin(s.inputs.sw, 18)}\n          (${hex(s.inputs.sw, 5)})`;
    case "key":
      return `KEY[3:0] = ${bin(s.inputs.key, 4)} (0 = pressed)`;
    case "ledr":
      return `LEDR[17:0] = ${bin(s.outputs.ledr, 18)}`;
    case "ledg":
      return `LEDG[8:0] = ${bin(s.outputs.ledg, 9)}`;
    case "hex":
      return s.outputs.hex
        .map((h, i) => `HEX${i}=${bin(h, 7)}`)
        .reverse()
        .join("\n");
    case "lcd":
      return s.lcd.on
        ? s.lcd.rows.map((r) => `"${String.fromCharCode(...r.map((c) => (c >= 0x20 && c < 0x7f ? c : 0xb7)))}"`).join("\n")
        : "Display off";
    case "vga":
      return s.vga.synced ? "640x480 @ 60 Hz, 25 MHz pixel clock" : "No sync on HS/VS";
    case "ir":
      return s.lastIr ? `Last key: ${s.lastIr.label} (${hex(s.lastIr.keyCode, 2)})` : "No frame received yet";
    case "osc":
      return `CLOCK_50 · ${(s.cycles / 1e6).toFixed(1)} M cycles since power-on`;
    default:
      return null;
  }
}
