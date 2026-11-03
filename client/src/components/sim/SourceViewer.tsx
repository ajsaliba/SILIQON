import { useState } from "react";
import { useApi, type DesignDetail } from "../../lib/api";
import { siliqonTest } from "../../sim/designs/siliqonTest";
import { CodeBlock } from "../ui/CodeBlock";

/** The Verilog loaded into the FPGA, fetched from the API with a bundled fallback. */
export function SourceViewer({ designId }: { designId: string }) {
  const api = useApi<DesignDetail>(`/api/designs/${designId}`);
  const sources = api.data?.sources ?? siliqonTest.fallbackSource;
  const [active, setActive] = useState(0);
  const file = sources[Math.min(active, sources.length - 1)];

  return (
    <div className="space-y-4 p-6">
      <div>
        <div className="meta">Verilog · {siliqonTest.topLevel}</div>
        <div className="mt-2 text-[22px] font-semibold text-ink-900">{api.data?.name ?? siliqonTest.name}</div>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-600">
          {api.data?.description ?? "Board bring-up design: ALU on the switches, LED scanner, heartbeat, LCD driver and VGA test pattern."}
        </p>
        {api.error && <p className="mt-2 text-[13px] text-amber-700">Showing the bundled copy — API unavailable.</p>}
      </div>
      {sources.length > 1 && (
        <div className="flex gap-1">
          {sources.map((s, i) => (
            <button key={s.path} onClick={() => setActive(i)} className={`chip ${i === active ? "border-brand-500 text-brand-600" : ""}`}>
              {s.path}
            </button>
          ))}
        </div>
      )}
      <CodeBlock code={file.content} title={`designs/${designId}/${file.path}`} maxHeight="60vh" />
    </div>
  );
}
