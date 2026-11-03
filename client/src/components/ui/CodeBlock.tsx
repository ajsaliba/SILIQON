import { Check, Copy } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

const KEYWORDS = new Set(
  "module endmodule input output inout wire reg always assign begin end if else case endcase default posedge negedge or and not localparam parameter function endfunction integer for generate endgenerate genvar initial".split(
    " ",
  ),
);

/** Tiny Verilog highlighter: comments, strings, numbers, keywords. */
function highlight(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(\d+'[sS]?[bBoOdDhH][0-9a-fA-F_xXzZ]+|\b\d[\d_]*\b)|(`?\b[A-Za-z_]\w*\b)|(\s+|.)/g;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(line))) {
    const [tok, comment, str, num, word] = m;
    const k = i++;
    if (comment) out.push(<span key={k} className="text-ink-400 italic">{tok}</span>);
    else if (str) out.push(<span key={k} className="text-[#a3480b]">{tok}</span>);
    else if (num) out.push(<span key={k} className="text-[#7a3db8]">{tok}</span>);
    else if (word && KEYWORDS.has(word)) out.push(<span key={k} className="font-medium text-brand-600">{tok}</span>);
    else if (word && /^[A-Z][A-Z0-9_]+$/.test(word)) out.push(<span key={k} className="text-[#0f7a55]">{tok}</span>);
    else out.push(tok);
  }
  return out;
}

export function CodeBlock({ code, title, maxHeight = "70vh" }: { code: string; title?: string; maxHeight?: string }) {
  const lines = useMemo(() => code.replace(/\r\n/g, "\n").split("\n"), [code]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-ink-200 bg-white">
      <div className="flex items-center justify-between border-b border-ink-200 bg-ink-50 px-4 py-2.5">
        <span className="font-code text-[12px] text-ink-600">{title}</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-700 hover:text-brand-500">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-auto py-3 font-code text-[12.5px] leading-[1.6]" style={{ maxHeight }}>
        <code>
          {lines.map((l, i) => (
            <div key={i} className="flex hover:bg-ink-50">
              <span className="w-12 shrink-0 pr-4 text-right text-ink-300 select-none">{i + 1}</span>
              <span className="pr-4 whitespace-pre text-ink-800">{highlight(l)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
