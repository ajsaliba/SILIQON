import { Download, Search } from "lucide-react";
import { useDeferredValue, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { pinsUrl, useApi, type Pin } from "../../lib/api";
import { PinTable } from "../ui/PinTable";

/** Searchable view over GET /api/pins; filters live in the URL so links can share them. */
export function PinExplorer() {
  const [params, setParams] = useSearchParams();
  const group = params.get("group") ?? "";
  const q = params.get("q") ?? "";
  const deferredQ = useDeferredValue(q);

  const groups = useApi<{ name: string; count: number }[]>("/api/pins/groups");
  const pins = useApi<{ total: number; pins: Pin[] }>(pinsUrl(group || undefined, deferredQ || undefined));

  const sortedGroups = useMemo(() => [...(groups.data ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [groups.data]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const downloadCsv = () => {
    if (!pins.data) return;
    const header = "Signal,Direction,Location,Bank,I/O Standard,Group";
    const body = pins.data.pins.map((p) => [p.signal, p.direction, p.location, p.bank ?? "", p.ioStandard, p.group].join(","));
    const url = URL.createObjectURL(new Blob([[header, ...body].join("\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "siliqon_de2-115_pins.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[220px] flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => update("q", e.target.value)}
            placeholder="Search signal or pin, e.g. LEDR or AB28"
            className="w-full border border-ink-300 bg-white py-2.5 pr-3 pl-9 font-mono text-[14px] text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none"
          />
        </label>
        <select
          value={group}
          onChange={(e) => update("group", e.target.value)}
          className="border border-ink-300 bg-white px-3 py-2.5 text-[14px] text-ink-900"
        >
          <option value="">All peripherals</option>
          {sortedGroups.map((g) => (
            <option key={g.name} value={g.name}>
              {g.name} ({g.count})
            </option>
          ))}
        </select>
        <button type="button" className="btn-ghost" onClick={downloadCsv} disabled={!pins.data}>
          <Download className="h-4 w-4" /> CSV
        </button>
      </div>
      {pins.data && (
        <div className="font-mono text-[12px] text-ink-500">
          {pins.data.total} pin{pins.data.total === 1 ? "" : "s"}
        </div>
      )}
      <PinTable state={pins} />
    </div>
  );
}
