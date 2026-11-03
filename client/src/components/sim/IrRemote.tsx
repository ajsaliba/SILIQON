import { simulator } from "../../sim/simulator";

/** Buttons of the remote that ships with the DE2-115 (manual Figure 6-18, Table 6-3). */
const KEYS: { label: string; code: number; kind?: "letter" | "num" | "nav" | "power" }[][] = [
  [
    { label: "A", code: 0x0f, kind: "letter" },
    { label: "B", code: 0x13, kind: "letter" },
    { label: "C", code: 0x10, kind: "letter" },
    { label: "⏻", code: 0x12, kind: "power" },
  ],
  [
    { label: "1", code: 0x01, kind: "num" },
    { label: "2", code: 0x02, kind: "num" },
    { label: "3", code: 0x03, kind: "num" },
    { label: "CH▲", code: 0x1a, kind: "nav" },
  ],
  [
    { label: "4", code: 0x04, kind: "num" },
    { label: "5", code: 0x05, kind: "num" },
    { label: "6", code: 0x06, kind: "num" },
    { label: "CH▼", code: 0x1e, kind: "nav" },
  ],
  [
    { label: "7", code: 0x07, kind: "num" },
    { label: "8", code: 0x08, kind: "num" },
    { label: "9", code: 0x09, kind: "num" },
    { label: "VOL▲", code: 0x1b, kind: "nav" },
  ],
  [
    { label: "MENU", code: 0x11, kind: "letter" },
    { label: "0", code: 0x00, kind: "num" },
    { label: "RETURN", code: 0x17, kind: "letter" },
    { label: "VOL▼", code: 0x1f, kind: "nav" },
  ],
  [
    { label: "▶❚❚", code: 0x16, kind: "letter" },
    { label: "◀", code: 0x14, kind: "letter" },
    { label: "▶", code: 0x18, kind: "letter" },
    { label: "MUTE", code: 0x0c, kind: "nav" },
  ],
];

const STYLE = {
  letter: "border-sky-500/50 text-sky-300 bg-white/[0.03]",
  num: "border-transparent bg-slate-600 text-white",
  nav: "border-transparent bg-slate-400 text-white",
  power: "border-transparent bg-sky-600 text-white",
} as const;

export function IrRemote({ powered }: { powered: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[220px] rounded-[22px] border border-white/10 bg-gradient-to-b from-[#e9ebef] to-[#cfd3da] p-3 pb-5 shadow-xl shadow-black/50">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="h-1.5 w-6 rounded-full bg-slate-800/70" title="IR LED" />
        <span className="font-mono text-[9px] font-semibold tracking-widest text-slate-500">NEC · 38 kHz</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {KEYS.flat().map((k) => (
          <button
            key={k.label}
            type="button"
            title={`${k.label} — key code 0x${k.code.toString(16).toUpperCase().padStart(2, "0")}`}
            onClick={() => simulator.sendIr({ keyCode: k.code, label: k.label })}
            className={`grid aspect-square place-items-center rounded-full border text-[9px] font-semibold shadow-sm transition active:scale-90 ${STYLE[k.kind ?? "num"]} ${
              k.kind === "letter" ? "!bg-white !text-sky-700" : ""
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-md bg-slate-800 px-2 py-1 text-center font-mono text-[9px] tracking-widest text-slate-300">
        {powered ? "POINT AT U21" : "BOARD OFF"}
      </div>
    </div>
  );
}
