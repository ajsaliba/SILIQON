import { ArrowRight, Loader2, ServerCrash } from "lucide-react";
import { Link } from "react-router-dom";
import type { Pin } from "../../lib/api";

interface Props {
  state: { data: { total: number; pins: Pin[] } | null; error: string | null; loading: boolean };
  compact?: boolean;
  limit?: number;
  moreHref?: string;
}

const DIR_STYLE: Record<Pin["direction"], string> = {
  Input: "text-brand-600",
  Output: "text-[#b4540a]",
  Bidir: "text-[#7a3db8]",
};

/** FPGA pin assignments as served by GET /api/pins. */
export function PinTable({ state, compact, limit, moreHref }: Props) {
  if (state.loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-[14px] text-ink-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading pin assignments…
      </div>
    );
  }
  if (state.error || !state.data) {
    return (
      <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-4 text-[14px] text-amber-900">
        <ServerCrash className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Pin data comes from the SILIQON API server. Start it with <code className="font-mono">npm run dev</code> ({state.error ?? "no data"}).
        </span>
      </div>
    );
  }

  const rows = limit ? state.data.pins.slice(0, limit) : state.data.pins;
  const cell = compact ? "px-3 py-1.5" : "px-4 py-2";

  return (
    <div className="border border-ink-200">
      <div className="max-h-[440px] overflow-auto">
        <table className="w-full text-left font-mono text-[12.5px]">
          <thead className="sticky top-0 bg-ink-50 font-sans text-[12px] font-semibold text-ink-500">
            <tr className="border-b border-ink-200">
              <th className={cell}>Signal</th>
              <th className={cell}>FPGA pin</th>
              <th className={cell}>Dir</th>
              {!compact && <th className={cell}>Bank</th>}
              <th className={cell}>I/O standard</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((p) => (
              <tr key={p.signal} className="hover:bg-brand-50/60">
                <td className={`${cell} text-ink-900`}>{p.signal}</td>
                <td className={`${cell} text-brand-600`}>{p.location}</td>
                <td className={`${cell} ${DIR_STYLE[p.direction]}`}>{compact ? p.direction[0] : p.direction}</td>
                {!compact && <td className={`${cell} text-ink-600`}>{p.bank ?? "—"}</td>}
                <td className={`${cell} text-ink-600`}>{p.ioStandard}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {limit && state.data.total > limit && moreHref && (
        <Link to={moreHref} className="flex items-center justify-center gap-2 border-t border-ink-200 px-3 py-2.5 text-[12px] font-semibold text-ink-900 hover:bg-ink-50">
          View all {state.data.total} pins <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
