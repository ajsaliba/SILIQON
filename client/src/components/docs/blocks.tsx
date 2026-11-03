import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { pinsUrl, useApi, type Pin } from "../../lib/api";
import { PinTable } from "../ui/PinTable";

export function H2({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="mt-14 mb-4 scroll-mt-24 text-[26px] leading-tight font-semibold text-ink-900">
      {children}
    </h2>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p className="my-4 text-[17px] leading-[1.7] text-ink-700">{children}</p>;
}

export function UL({ items }: { items: ReactNode[] }) {
  return (
    <ul className="my-4 space-y-2.5 text-[17px] text-ink-700">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3.5 leading-relaxed">
          <span className="mt-[11px] h-[5px] w-[5px] shrink-0 bg-brand-500" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

export function OL({ items }: { items: ReactNode[] }) {
  return (
    <ol className="my-5 space-y-3 text-[17px] text-ink-700">
      {items.map((it, i) => (
        <li key={i} className="flex gap-4 leading-relaxed">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center border border-ink-900 font-mono text-[12px] text-ink-900">{i + 1}</span>
          <span>{it}</span>
        </li>
      ))}
    </ol>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="bg-ink-100 px-1.5 py-0.5 font-mono text-[0.86em] text-ink-900">{children}</code>;
}

export function Callout({ kind = "info", title, children }: { kind?: "info" | "warn"; title?: string; children: ReactNode }) {
  const warn = kind === "warn";
  const Icon = warn ? TriangleAlert : Info;
  return (
    <div className={`my-7 flex gap-4 border-l-2 p-5 text-[15px] ${warn ? "border-amber-500 bg-amber-50" : "border-brand-500 bg-brand-50"}`}>
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${warn ? "text-amber-600" : "text-brand-500"}`} />
      <div className="leading-relaxed text-ink-700">
        {title && <div className="mb-1 text-[16px] font-medium text-ink-900">{title}</div>}
        {children}
      </div>
    </div>
  );
}

export function Table({ head, rows, mono = [] }: { head: string[]; rows: ReactNode[][]; mono?: number[] }) {
  return (
    <div className="my-7 overflow-x-auto border-t border-ink-900">
      <table className="w-full text-left text-[15px]">
        <thead className="font-semibold text-[12px] text-ink-500">
          <tr className="border-b border-ink-200">
            {head.map((h) => (
              <th key={h} className="px-3 py-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-200">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-ink-50">
              {r.map((c, j) => (
                <td key={j} className={`px-3 py-3 align-top ${mono.includes(j) ? "font-mono text-[13px] text-brand-600" : "text-ink-700"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Live pin table for one board peripheral, from GET /api/pins?group=…. */
export function Pins({ group, title }: { group: string; title?: string }) {
  const state = useApi<{ total: number; pins: Pin[] }>(pinsUrl(group));
  return (
    <div className="my-8">
      <div className="mb-3 flex items-baseline justify-between">
        <div className="text-[13px] font-semibold text-ink-900">{title ?? `Pin assignments — ${group}`}</div>
        {state.data && <span className="font-mono text-[12px] text-ink-500">{state.data.total} pins</span>}
      </div>
      <PinTable state={state} />
    </div>
  );
}

/** Jump to this part in the simulator, pre-selected in the inspector. */
export function TryIt({ component, children }: { component: string; children?: ReactNode }) {
  return (
    <Link to={`/simulator?select=${component}`} className="group my-8 flex items-center gap-5 border border-ink-200 p-5 transition-colors hover:border-ink-900">
      <div className="flex-1">
        <div className="meta">Simulator</div>
        <div className="mt-1 text-[18px] font-normal text-ink-900">Try it on the board</div>
        <div className="mt-0.5 text-[15px] text-ink-600">{children ?? "Open the board with this part selected."}</div>
      </div>
      <span className="grid h-12 w-12 shrink-0 place-items-center bg-ink-900 text-white transition-colors group-hover:bg-brand-500">
        <ArrowRight className="h-5 w-5" />
      </span>
    </Link>
  );
}

export function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="my-8 grid grid-cols-2 gap-px bg-ink-200 sm:grid-cols-4">
      {items.map(([v, l]) => (
        <div key={l} className="bg-white p-5">
          <div className="text-[28px] font-semibold text-ink-900">{v}</div>
          <div className="mt-1 text-[13px] text-ink-500">{l}</div>
        </div>
      ))}
    </div>
  );
}
