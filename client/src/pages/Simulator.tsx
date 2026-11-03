import { Activity, Code2, Cpu, HardDriveDownload, Keyboard, Pause, Play, Power, RotateCcw, ScanSearch } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Board } from "../components/board/Board";
import { Inspector } from "../components/sim/Inspector";
import { IoMonitor } from "../components/sim/IoMonitor";
import { IrRemote } from "../components/sim/IrRemote";
import { SourceViewer } from "../components/sim/SourceViewer";
import { VgaMonitor } from "../components/sim/VgaMonitor";
import { componentById } from "../data/components";
import { simulator, type SimSnapshot } from "../sim/simulator";
import { useSimulator } from "../sim/useSimulator";

type Tab = "inspect" | "io" | "verilog";

const SPEEDS = [0.1, 0.25, 0.5, 1, 2];
/** Z X C V = KEY3 KEY2 KEY1 KEY0, laid out left-to-right like on the board. */
const KEY_BINDINGS: Record<string, number> = { z: 3, x: 2, c: 1, v: 0 };

let autoPowered = false;

export function SimulatorPage() {
  const snap = useSimulator();
  // Docs pages deep-link here with ?select=<component id>.
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<string | null>(() => {
    const id = params.get("select");
    return id && componentById.has(id) ? id : null;
  });
  const [tab, setTab] = useState<Tab>("inspect");

  // The board arrives with the test design in its EPCS64; switch it on once.
  useEffect(() => {
    if (!autoPowered) {
      autoPowered = true;
      simulator.powerOn();
    }
  }, []);

  useKeyboardShortcuts();

  const select = (id: string) => {
    setSelected(id);
    setTab("inspect");
  };

  return (
    <div className="bg-ink-50">
      <div className="border-b border-ink-200 bg-white">
        <div className="animate-rise mx-auto max-w-[1600px] px-5 pt-10 pb-6 sm:px-10">
          <div className="eyebrow">Simulator</div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-[32px] leading-tight font-semibold text-ink-900 sm:text-[40px]">DE2-115 digital twin</h1>
            <p className="max-w-xl text-[15px] text-ink-600">
              Click any part of the board to inspect it. Switches, push-buttons, the power switch and SW19 work like the real hardware.
            </p>
          </div>
        </div>
        <Toolbar snap={snap} />
      </div>

      <div className="mx-auto max-w-[1600px] px-5 py-6 sm:px-10">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0 space-y-6">
            <section className="border border-ink-200 bg-white p-2 sm:p-3" aria-label="DE2-115 board">
              <Board snap={snap} selected={selected} onSelect={select} />
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px_minmax(0,0.85fr)]">
              <Panel title="VGA monitor" sub="J13 · ADV7123">
                <VgaMonitor snap={snap} />
              </Panel>
              <Panel title="IR remote" sub="→ U21">
                <IrRemote powered={snap.power !== "off"} />
              </Panel>
              <TestDesignGuide />
            </div>
          </div>

          <aside className="flex max-h-[calc(100vh-96px)] min-h-[560px] flex-col overflow-hidden border border-ink-200 bg-white xl:sticky xl:top-[88px]">
            <div className="flex border-b border-ink-200">
              <TabButton active={tab === "inspect"} onClick={() => setTab("inspect")} icon={<ScanSearch className="h-4 w-4" />}>
                Inspector
              </TabButton>
              <TabButton active={tab === "io"} onClick={() => setTab("io")} icon={<Activity className="h-4 w-4" />}>
                I/O monitor
              </TabButton>
              <TabButton active={tab === "verilog"} onClick={() => setTab("verilog")} icon={<Code2 className="h-4 w-4" />}>
                Verilog
              </TabButton>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {tab === "inspect" && <Inspector id={selected} snap={snap} />}
              {tab === "io" && <IoMonitor snap={snap} />}
              {tab === "verilog" && <SourceViewer designId={snap.design.id} />}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

const STATUS: Record<SimSnapshot["power"], { label: string; dot: string }> = {
  off: { label: "Powered off", dot: "bg-ink-400" },
  configuring: { label: "Configuring FPGA…", dot: "bg-amber-400 animate-pulse" },
  running: { label: "Running", dot: "bg-emerald-500" },
  unconfigured: { label: "FPGA unconfigured", dot: "bg-red-500" },
};

function Toolbar({ snap }: { snap: SimSnapshot }) {
  const powered = snap.power !== "off";
  const status = STATUS[snap.power];
  const [help, setHelp] = useState(false);

  return (
    <div className="border-t border-ink-200">
      <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-5 py-3 sm:px-10">
        <button type="button" onClick={() => simulator.togglePower()} className={powered ? "btn-tool border-ink-900" : "btn-tool border-brand-500 bg-brand-500 text-white hover:bg-brand-600"}>
          <Power className="h-4 w-4" /> {powered ? "Power off" : "Power on"}
        </button>

        <div className="mx-2 flex items-center gap-2.5 text-[15px]">
          <span className={`h-2.5 w-2.5 rounded-full ${status.dot}`} />
          <span className="text-ink-900">{status.label}</span>
          {snap.power === "running" && <span className="font-mono text-[13px] text-ink-500">{snap.design.topLevel}</span>}
        </div>

        <span className="mx-1 hidden h-6 w-px bg-ink-200 lg:block" />

        <button type="button" className="btn-tool" onClick={() => simulator.setPaused(!snap.paused)} disabled={!powered}>
          {snap.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {snap.paused ? "Resume" : "Pause"}
        </button>

        <label className="font-semibold flex items-center gap-2 text-[13px] text-ink-600">
          Clock
          <select
            value={snap.speed}
            onChange={(e) => simulator.setSpeed(Number(e.target.value))}
            className="border border-ink-200 bg-white px-2 py-2 font-mono text-[12px] tracking-normal text-ink-900 normal-case"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x · {(50 * s).toFixed(s < 1 ? 1 : 0)} MHz
              </option>
            ))}
          </select>
        </label>

        <span className="mx-1 hidden h-6 w-px bg-ink-200 lg:block" />

        <button
          type="button"
          className="btn-tool"
          disabled={!powered || snap.runProg !== "RUN"}
          title={snap.runProg !== "RUN" ? "JTAG programming needs SW19 in RUN" : "Load the design into the FPGA over JTAG (.sof)"}
          onClick={() => simulator.programJtag()}
        >
          <Cpu className="h-4 w-4" /> Program FPGA
        </button>
        <button
          type="button"
          className="btn-tool"
          disabled={!powered || snap.runProg !== "PROG"}
          title={snap.runProg !== "PROG" ? "Set SW19 to PROG to write the EPCS64" : "Write the design into the EPCS64 (.pof)"}
          onClick={() => simulator.programEpcs()}
        >
          <HardDriveDownload className="h-4 w-4" /> Program EPCS64
        </button>
        <button type="button" className="btn-tool" onClick={() => simulator.setAllSwitches(0)} title="Move every slide switch down">
          <RotateCcw className="h-4 w-4" /> Switches to 0
        </button>

        <button type="button" className="btn-tool ml-auto" onClick={() => setHelp((h) => !h)} aria-expanded={help}>
          <Keyboard className="h-4 w-4" /> Shortcuts
        </button>
        {help && (
          <div className="absolute top-full right-5 z-30 mt-1 w-80 border border-ink-200 bg-white p-5 text-[15px] shadow-xl sm:right-10">
            <div className="eyebrow mb-4">Keyboard</div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-ink-700">
              <dt><Kbd>0</Kbd>–<Kbd>9</Kbd></dt>
              <dd>Toggle SW0–SW9</dd>
              <dt><Kbd>Z</Kbd><Kbd>X</Kbd><Kbd>C</Kbd><Kbd>V</Kbd></dt>
              <dd>Hold KEY3 KEY2 KEY1 KEY0</dd>
              <dt><Kbd>P</Kbd></dt>
              <dd>Power on / off</dd>
              <dt><Kbd>Space</Kbd></dt>
              <dd>Pause / resume clock</dd>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const isTyping = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k in KEY_BINDINGS) {
        if (!e.repeat) simulator.setKey(KEY_BINDINGS[k], true);
      } else if (/^[0-9]$/.test(k) && !e.repeat) {
        simulator.toggleSwitch(Number(k));
      } else if (k === "p" && !e.repeat) {
        simulator.togglePower();
      } else if (k === " " && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof SVGElement)) {
        e.preventDefault();
        simulator.setPaused(!simulator.getSnapshot().paused);
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in KEY_BINDINGS) simulator.setKey(KEY_BINDINGS[k], false);
    };
    // Releasing every button when focus leaves avoids keys getting stuck down.
    const blur = () => [0, 1, 2, 3].forEach((i) => simulator.setKey(i, false));
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      blur();
    };
  }, []);
}

function TestDesignGuide() {
  const rows: [string, string][] = [
    ["SW7–SW0", "Operand A → HEX7·HEX6"],
    ["SW15–SW8", "Operand B → HEX5·HEX4"],
    ["SW17–SW16", "00 ADD · 01 SUB · 10 MUL · 11 XOR"],
    ["HEX3–HEX0", "16-bit result, also on LCD & VGA"],
    ["KEY0", "Reset (hold)"],
    ["KEY1", "Pause the LEDG scanner"],
    ["KEY2", "Scanner 4x faster"],
    ["KEY3", "Lamp test"],
  ];
  return (
    <Panel title="Loaded design" sub="siliqon_test.v">
      <dl className="space-y-2 text-[14px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-24 shrink-0 font-mono text-[13px] text-brand-600">{k}</dt>
            <dd className="text-ink-700">{v}</dd>
          </div>
        ))}
      </dl>
      <Link to="/docs/test-design" className="link-arrow mt-6">
        How it works <ArrowRight className="h-4 w-4" />
      </Link>
    </Panel>
  );
}

function Panel({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="border border-ink-200 bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-ink-200 pb-3">
        <h2 className="text-[17px] font-normal text-ink-900">{title}</h2>
        {sub && <span className="font-mono text-[12px] text-ink-500">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-1 items-center justify-center gap-2 px-3 py-3.5 text-[14px] transition-colors ${
        active ? "text-ink-900 after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-brand-500" : "text-ink-500 hover:text-ink-900"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="mx-0.5 border border-ink-300 bg-ink-50 px-1.5 py-0.5 font-mono text-[12px] text-ink-900">{children}</kbd>;
}
