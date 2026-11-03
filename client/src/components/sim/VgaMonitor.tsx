import { useEffect, useRef } from "react";
import { simulator, type SimSnapshot } from "../../sim/simulator";

/** A monitor plugged into the board's VGA port (J13). */
export function VgaMonitor({ snap }: { snap: SimSnapshot }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { synced, version } = snap.vga;

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !synced) return;
    const fb = simulator.vga;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(fb.pixels), fb.width, fb.height), 0, 0);
  }, [synced, version]);

  const powered = snap.power !== "off";

  return (
    <figure className="flex flex-col items-center">
      <div className="w-full rounded-2xl border border-white/10 bg-gradient-to-b from-[#1b1f27] to-[#0d1016] p-3 pb-6 shadow-2xl shadow-black/60">
        <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-black ring-1 ring-black">
          <canvas
            ref={canvas}
            width={640}
            height={480}
            className={`h-full w-full [image-rendering:pixelated] transition-opacity duration-300 ${synced ? "opacity-100" : "opacity-0"}`}
          />
          {!synced && (
            <div className="absolute inset-0 grid place-items-center">
              {powered ? (
                <div className="rounded border border-white/15 bg-[#0b1a3a] px-4 py-2 text-center font-mono text-xs text-slate-200">
                  <div className="font-semibold tracking-widest">NO SIGNAL</div>
                  <div className="mt-0.5 text-[10px] text-slate-400">Check VGA cable · D-SUB</div>
                </div>
              ) : (
                <div className="h-1.5 w-1.5 rounded-full bg-white/10" />
              )}
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.12)_50%)] bg-[length:100%_3px] opacity-40" />
        </div>
        <div className="mt-2 flex items-center justify-between px-1 font-mono text-[10px] text-slate-500">
          <span>SILIQON · VGA MONITOR</span>
          <span className="flex items-center gap-1.5">
            {synced ? simulator.vga.mode : powered ? "searching…" : "standby"}
            <span className={`h-1.5 w-1.5 rounded-full ${synced ? "bg-emerald-400" : powered ? "bg-amber-400" : "bg-slate-600"}`} />
          </span>
        </div>
      </div>
      <div className="h-6 w-20 bg-gradient-to-b from-[#1b1f27] to-[#0d1016]" />
      <div className="h-2 w-44 rounded-t-lg bg-[#1b1f27]" />
    </figure>
  );
}
