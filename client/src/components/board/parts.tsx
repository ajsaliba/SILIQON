import { memo, useCallback, useRef, type KeyboardEvent, type ReactNode } from "react";
import { glyphRows } from "../../sim/font5x8";

/* -------------------------------------------------------------------------- */
/*  Hotspot: focusable, hoverable, clickable region over the board photo      */
/* -------------------------------------------------------------------------- */

interface HotspotProps {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  selected?: boolean;
  onActivate?: () => void;
  children?: ReactNode;
  pad?: number;
}

export function Hotspot({ label, x, y, w, h, selected, onActivate, children, pad = 2 }: HotspotProps) {
  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate?.();
    }
  };
  return (
    <g
      className="hotspot"
      role="button"
      tabIndex={0}
      aria-label={label}
      data-selected={selected ? "true" : "false"}
      onClick={onActivate}
      onKeyDown={onKeyDown}
    >
      <title>{label}</title>
      {children}
      <rect
        className="hotspot-ring"
        x={x - pad}
        y={y - pad}
        width={w + pad * 2}
        height={h + pad * 2}
        strokeWidth={1.4}
        pointerEvents="all"
      />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shared <defs>                                                              */
/* -------------------------------------------------------------------------- */

export function OverlayDefs() {
  return (
    <defs>
      <radialGradient id="halo-red">
        <stop offset="0" stopColor="#ff5a40" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#ff2a10" stopOpacity="0.45" />
        <stop offset="1" stopColor="#ff2a10" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="halo-green">
        <stop offset="0" stopColor="#8dffa4" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="#2dff6a" stopOpacity="0.45" />
        <stop offset="1" stopColor="#2dff6a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="halo-ir">
        <stop offset="0" stopColor="#c58bff" stopOpacity="0.9" />
        <stop offset="1" stopColor="#8a3dff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="lever" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f2f3f5" />
        <stop offset="0.55" stopColor="#c3c8cf" />
        <stop offset="1" stopColor="#8d949d" />
      </linearGradient>
      <linearGradient id="seg-face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b5bdc4" />
        <stop offset="1" stopColor="#9ea7af" />
      </linearGradient>
      <linearGradient id="lcd-glass-on" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9aab92" />
        <stop offset="1" stopColor="#879a80" />
      </linearGradient>
      <linearGradient id="lcd-glass-off" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#56655c" />
        <stop offset="1" stopColor="#47544c" />
      </linearGradient>
      <filter id="seg-glow" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="1.1" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

/* -------------------------------------------------------------------------- */
/*  LED: only drawn when lit — the photo already shows the unlit package       */
/* -------------------------------------------------------------------------- */

export const LedGlow = memo(function LedGlow({ cx, cy, on, color }: { cx: number; cy: number; on: boolean; color: "red" | "green" }) {
  if (!on) return null;
  return (
    <g pointerEvents="none">
      <circle cx={cx} cy={cy} r={15} fill={`url(#halo-${color})`} style={{ mixBlendMode: "screen" }} />
      <rect x={cx - 3} y={cy - 4.5} width={6} height={9} rx={1} fill={color === "red" ? "#ff4a30" : "#5dff86"} />
      <rect x={cx - 1.8} y={cy - 3.2} width={3.6} height={3} rx={1} fill="#fff" opacity={0.85} />
    </g>
  );
});

/* -------------------------------------------------------------------------- */
/*  Slide switch lever drawn over the photographed switch body                */
/* -------------------------------------------------------------------------- */

export const SlideSwitch = memo(function SlideSwitch({
  cx,
  top,
  height,
  up,
  label,
  onToggle,
  selected,
}: {
  cx: number;
  top: number;
  height: number;
  up: boolean;
  label: string;
  onToggle: () => void;
  selected: boolean;
}) {
  const w = 22;
  const leverH = height * 0.42;
  const travel = height - leverH - 8;
  return (
    <Hotspot label={`${label}: ${up ? "UP (1)" : "DOWN (0)"}`} x={cx - w / 2} y={top} w={w} h={height} onActivate={onToggle} selected={selected}>
      <rect x={cx - w / 2} y={top} width={w} height={height} rx={1.5} fill="#1b1c1f" />
      <rect x={cx - 5} y={top + 4} width={10} height={height - 8} rx={1} fill="#060607" />
      <g style={{ transform: `translateY(${up ? 0 : travel}px)`, transition: "transform 90ms ease-out" }}>
        <rect x={cx - 8} y={top + 4} width={16} height={leverH} rx={1.2} fill="url(#lever)" stroke="#5d646d" strokeWidth={0.5} />
        {[0.3, 0.5, 0.7].map((f) => (
          <line key={f} x1={cx - 5.5} x2={cx + 5.5} y1={top + 4 + leverH * f} y2={top + 4 + leverH * f} stroke="#737b85" strokeWidth={0.7} />
        ))}
      </g>
    </Hotspot>
  );
});

/* -------------------------------------------------------------------------- */
/*  Push-button: press-and-hold over the photographed tactile switch          */
/* -------------------------------------------------------------------------- */

export const PushButton = memo(function PushButton({
  cx,
  cy,
  size,
  pressed,
  label,
  onPress,
  selected,
}: {
  cx: number;
  cy: number;
  size: number;
  pressed: boolean;
  label: string;
  onPress: (down: boolean) => void;
  selected: boolean;
}) {
  const held = useRef(false);
  const down = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      try {
        // Keeps the button held even if the pointer slides off before release.
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointers can't be captured; pointerup still releases the key.
      }
      held.current = true;
      onPress(true);
    },
    [onPress],
  );
  const up = useCallback(() => {
    if (!held.current) return;
    held.current = false;
    onPress(false);
  }, [onPress]);

  return (
    <g onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <Hotspot label={`${label}: ${pressed ? "pressed (0)" : "released (1)"}`} x={cx - size / 2} y={cy - size / 2} w={size} h={size} selected={selected}>
        {pressed && (
          <g pointerEvents="none">
            <circle cx={cx} cy={cy} r={size * 0.33} fill="#000" opacity={0.45} />
            <circle cx={cx} cy={cy} r={size * 0.33} fill="none" stroke="#000" strokeOpacity={0.6} strokeWidth={2.5} />
          </g>
        )}
      </Hotspot>
    </g>
  );
});

/* -------------------------------------------------------------------------- */
/*  7-segment digit, scaled into the photographed display package             */
/* -------------------------------------------------------------------------- */

const L = 9, R = 35, T = 8, M = 36, B = 64, t = 3.4;
const horiz = (y: number) =>
  `${L + t},${y} ${L + 2 * t},${y - t} ${R - 2 * t},${y - t} ${R - t},${y} ${R - 2 * t},${y + t} ${L + 2 * t},${y + t}`;
const vert = (x: number, y1: number, y2: number) =>
  `${x},${y1 + t} ${x + t},${y1 + 2 * t} ${x + t},${y2 - 2 * t} ${x},${y2 - t} ${x - t},${y2 - 2 * t} ${x - t},${y1 + 2 * t}`;
/** Segment outlines indexed a..g (bit 0..6 of the HEX bus), in a 44 x 72 box. */
const SEGMENTS = [horiz(T), vert(R, T, M), vert(R, M, B), horiz(B), vert(L, M, B), vert(L, T, M), horiz(M)];

export const SevenSegment = memo(function SevenSegment({
  x,
  y,
  w,
  h,
  pattern,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  pattern: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${w / 44} ${h / 72})`} pointerEvents="none">
      <g transform="translate(2 0) skewX(-6)">
        {SEGMENTS.map((pts, i) => {
          const lit = ((pattern >> i) & 1) === 0;
          return <polygon key={i} points={pts} fill={lit ? "#ff2a14" : "#cdd3d8"} opacity={lit ? 1 : 0.75} filter={lit ? "url(#seg-glow)" : undefined} />;
        })}
        <circle cx={41} cy={B} r={2.6} fill="#cdd3d8" opacity={0.75} />
      </g>
    </g>
  );
});

/* -------------------------------------------------------------------------- */
/*  16x2 LCD glass                                                            */
/* -------------------------------------------------------------------------- */

const LcdChar = memo(function LcdChar({
  x,
  y,
  pitch,
  dot,
  code,
  cgram,
  on,
}: {
  x: number;
  y: number;
  pitch: number;
  dot: number;
  code: number;
  cgram: Uint8Array;
  on: boolean;
}) {
  const rows = on ? glyphRows(code, cgram) : null;
  const dots: ReactNode[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 5; c++) {
      const lit = rows ? (rows[r] >> (4 - c)) & 1 : 0;
      dots.push(
        <rect
          key={r * 5 + c}
          x={x + c * pitch}
          y={y + r * pitch}
          width={dot}
          height={dot}
          fill={lit ? "#141c12" : "#000"}
          opacity={lit ? 0.9 : 0.06}
        />,
      );
    }
  }
  return <g>{dots}</g>;
});

export function LcdGlass({
  x,
  y,
  w,
  h,
  rows,
  cgram,
  on,
  powered,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rows: [number[], number[]];
  cgram: Uint8Array;
  on: boolean;
  powered: boolean;
}) {
  // 16 columns of 5 dots + 1 dot gap; 2 rows of 8 dots with a 3-dot gap.
  const pitch = Math.min((w - 16) / (16 * 6), (h - 16) / 19);
  const dot = pitch * 0.82;
  const cellW = pitch * 6;
  const cellH = pitch * 11;
  const ox = x + (w - cellW * 16 + pitch) / 2;
  const oy = y + (h - cellH - pitch * 8) / 2;
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={w} height={h} fill={powered ? "url(#lcd-glass-on)" : "url(#lcd-glass-off)"} />
      <rect x={x} y={y} width={w} height={h * 0.45} fill="#fff" opacity={0.05} />
      {[0, 1].map((r) =>
        rows[r].map((code, c) => (
          <LcdChar key={`${r}-${c}`} x={ox + c * cellW} y={oy + r * cellH} pitch={pitch} dot={dot} code={code} cgram={cgram} on={on} />
        )),
      )}
    </g>
  );
}
