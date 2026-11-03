import { useMemo, useState } from "react";
import type { Pin } from "../../lib/api";

/** F780 ball rows: letters I, O, Q, S, X and Z are skipped on BGA packages. */
export const BALL_ROWS = "A B C D E F G H J K L M N P R T U V W Y AA AB AC AD AE AF AG AH".split(" ");
const N = 28;

/** Distinct, print-friendly colours per peripheral group. */
const GROUP_COLORS: Record<string, string> = {
  "Slide Switches": "#1c69d4",
  "Push-buttons": "#0b4a9e",
  LEDs: "#e0352b",
  "7-Segment Displays": "#f07b1d",
  "LCD Module": "#7a9a3a",
  VGA: "#8e44ad",
  "Audio CODEC / I2C": "#d6336c",
  "RS-232": "#495057",
  "PS/2": "#6f42c1",
  Ethernet: "#0ca678",
  "TV Decoder": "#c2185b",
  "USB (ISP1362)": "#1098ad",
  "IR Receiver": "#9c36b5",
  SRAM: "#e8a33d",
  SDRAM: "#b07d2b",
  Flash: "#5c940d",
  EEPROM: "#868e96",
  "SD Card": "#2b8a3e",
  "GPIO Expansion (JP5)": "#3b5bdb",
  "14-pin GPIO (JP4)": "#5f3dc4",
  HSMC: "#16191d",
  Clocks: "#f03e3e",
};
export const colorOf = (group: string) => GROUP_COLORS[group] ?? "#adb5bd";

/** Which die edge each bank sits on, verified against the ball positions. */
const BANK_LABELS: { bank: number; x: number; y: number; vertical?: boolean }[] = [
  { bank: 8, x: 0.25, y: -0.045 },
  { bank: 7, x: 0.75, y: -0.045 },
  { bank: 1, x: -0.045, y: 0.25, vertical: true },
  { bank: 2, x: -0.045, y: 0.75, vertical: true },
  { bank: 6, x: 1.045, y: 0.25, vertical: true },
  { bank: 5, x: 1.045, y: 0.75, vertical: true },
  { bank: 3, x: 0.25, y: 1.045 },
  { bank: 4, x: 0.75, y: 1.045 },
];

export function BallMap({ pins }: { pins: Pin[] }) {
  const [hover, setHover] = useState<Pin | null>(null);
  const [focus, setFocus] = useState<{ kind: "group" | "bank"; value: string } | null>(null);

  const byBall = useMemo(() => {
    const m = new Map<string, Pin>();
    for (const p of pins) m.set(p.location.replace("PIN_", ""), p);
    return m;
  }, [pins]);

  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pins) counts.set(p.group, (counts.get(p.group) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [pins]);

  const dim = (p: Pin | undefined) => {
    if (!focus) return false;
    if (!p) return true;
    return focus.kind === "group" ? p.group !== focus.value : String(p.bank) !== focus.value;
  };

  const S = 20; // cell size in SVG units
  const size = N * S;
  const pad = 34;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <svg viewBox={`${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}`} className="w-full" role="img" aria-label="EP4CE115F29 ball map">
          <rect x={-8} y={-8} width={size + 16} height={size + 16} fill="#f7f8f9" stroke="#c9ced4" />
          {/* Bank labels around the package edge */}
          {BANK_LABELS.map((b) => {
            const active = focus?.kind === "bank" && focus.value === String(b.bank);
            return (
              <g
                key={b.bank}
                className="cursor-pointer"
                onClick={() => setFocus(active ? null : { kind: "bank", value: String(b.bank) })}
                transform={`translate(${b.x * size} ${b.y * size}) ${b.vertical ? "rotate(-90)" : ""}`}
              >
                <rect x={-34} y={-9} width={68} height={18} fill={active ? "#1c69d4" : "#ffffff"} stroke={active ? "#1c69d4" : "#c9ced4"} />
                <text textAnchor="middle" y={4} fontSize={10} fontWeight={500} fill={active ? "#fff" : "#3b4148"} letterSpacing={1.2}>
                  BANK {b.bank}
                </text>
              </g>
            );
          })}
          {/* Column numbers and row letters */}
          {Array.from({ length: N }, (_, c) => (
            <text key={`c${c}`} x={c * S + S / 2} y={-14} textAnchor="middle" fontSize={7} fill="#9aa1a9" className="font-mono">
              {c % 3 === 0 ? c + 1 : ""}
            </text>
          ))}
          {BALL_ROWS.map((r, i) => (
            <text key={r} x={-14} y={i * S + S / 2 + 2.5} textAnchor="middle" fontSize={7} fill="#9aa1a9" className="font-mono">
              {i % 3 === 0 ? r : ""}
            </text>
          ))}
          {BALL_ROWS.map((r, ri) =>
            Array.from({ length: N }, (_, ci) => {
              const ball = `${r}${ci + 1}`;
              const p = byBall.get(ball);
              const faded = dim(p);
              return (
                <circle
                  key={ball}
                  cx={ci * S + S / 2}
                  cy={ri * S + S / 2}
                  r={p ? 7 : 3.2}
                  fill={p ? colorOf(p.group) : "#d5dade"}
                  opacity={faded ? 0.12 : 1}
                  stroke={hover === p && p ? "#16191d" : "none"}
                  strokeWidth={2}
                  onMouseEnter={() => p && setHover(p)}
                  onMouseLeave={() => setHover(null)}
                >
                  <title>{p ? `${ball} · ${p.signal} · ${p.group} · bank ${p.bank} · ${p.ioStandard}` : `${ball} · power, ground, configuration or unused`}</title>
                </circle>
              );
            }),
          )}
        </svg>
        <p className="mt-3 text-[13px] text-ink-500">
          Top view, ball A1 at the top left. Large dots are the {pins.length} balls wired to board peripherals; small dots are power,
          ground, configuration and unused balls. Click a bank or a peripheral to isolate it.
        </p>
      </div>

      <div className="space-y-6">
        <div className="min-h-[112px] border border-ink-200 bg-ink-50 p-4">
          {hover ? (
            <>
              <div className="meta">{hover.group}</div>
              <div className="mt-1.5 font-mono text-lg text-ink-900">{hover.signal}</div>
              <div className="mt-1 font-mono text-[13px] text-ink-600">
                {hover.location} · bank {hover.bank} · {hover.direction} · {hover.ioStandard}
              </div>
            </>
          ) : (
            <p className="text-[14px] text-ink-500">Hover a ball to see the board signal it carries.</p>
          )}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-ink-900">Peripherals</div>
            {focus && (
              <button type="button" onClick={() => setFocus(null)} className="text-[13px] text-brand-500 hover:underline">
                Show all
              </button>
            )}
          </div>
          <ul className="mt-3 max-h-[440px] space-y-0.5 overflow-auto">
            {groups.map(([g, n]) => {
              const active = focus?.kind === "group" && focus.value === g;
              return (
                <li key={g}>
                  <button
                    type="button"
                    onClick={() => setFocus(active ? null : { kind: "group", value: g })}
                    className={`flex w-full items-center gap-3 px-2 py-1.5 text-left text-[14px] transition-colors ${
                      active ? "bg-brand-50 text-ink-900" : "text-ink-700 hover:bg-ink-50"
                    }`}
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorOf(g) }} />
                    <span className="flex-1">{g}</span>
                    <span className="font-mono text-[12px] text-ink-500">{n}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
