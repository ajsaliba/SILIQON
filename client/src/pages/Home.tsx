import { ArrowRight, Pause, Play, Power } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Board } from "../components/board/Board";
import { BoardCrop } from "../components/ui/BoardCrop";
import { Reveal, useCountUp, useInView } from "../components/ui/Reveal";
import { GitHubIcon, SocialIcon } from "../components/ui/SocialIcon";
import { useApi } from "../lib/api";
import { CONTRIBUTOR, REPO_URL } from "../lib/project";
import { simulator } from "../sim/simulator";
import { useSimulator } from "../sim/useSimulator";

/** 10 s seamless loop of the board running; replace with real footage at the same paths. */
const HERO_VIDEO = "/hero/hero.mp4";
const HERO_POSTER = "/hero/hero-poster.jpg";

interface FpgaInfo {
  resources: { name: string; value: string }[];
}

/** Entry points; images are crops of the real board photo. */
const TEASERS = [
  {
    to: "/simulator",
    meta: ["Simulator", "Interactive"],
    title: "Flip the switches of a real DE2-115 — in your browser.",
    crop: { x: 260, y: 430, w: 400, h: 300 },
  },
  {
    to: "/fpga",
    meta: ["FPGA", "Cyclone IV E"],
    title: "Inside the EP4CE115: 114,480 logic elements, 432 M9K blocks and 266 multipliers.",
    crop: { x: 560, y: 270, w: 240, h: 180 },
  },
  {
    to: "/docs/lcd",
    meta: ["Displays", "HD44780"],
    title: "How the 16×2 character LCD turns bus writes into text.",
    crop: { x: 60, y: 350, w: 360, h: 270 },
  },
  {
    to: "/docs/vga",
    meta: ["Video", "ADV7123"],
    title: "VGA timing from 640×480 up to SXGA, explained mode by mode.",
    crop: { x: 440, y: 0, w: 240, h: 180 },
  },
];

const EXPLORE = [
  { to: "/docs/configuration", title: "Configuration", body: "JTAG, Active Serial and the EPCS64.", crop: { x: 150, y: 100, w: 288, h: 162 } },
  { to: "/docs/switches", title: "User I/O", body: "Switches, keys, LEDs and 7-segment displays.", crop: { x: 608, y: 523, w: 368, h: 207 } },
  { to: "/docs/audio", title: "Multimedia", body: "Audio CODEC, VGA DAC, TV decoder, IR.", crop: { x: 240, y: 0, w: 320, h: 180 } },
  { to: "/docs/ethernet", title: "Connectivity", body: "Gigabit Ethernet, USB, RS-232, PS/2.", crop: { x: 600, y: 0, w: 352, h: 198 } },
  { to: "/docs/gpio", title: "Expansion", body: "40-pin GPIO header and HSMC connector.", crop: { x: 700, y: 220, w: 276, h: 155 } },
  { to: "/docs/memory", title: "Memory", body: "SDRAM, SRAM, Flash, EEPROM and SD card.", crop: { x: 420, y: 370, w: 384, h: 216 } },
];

export function HomePage() {
  const snap = useSimulator();
  const fpga = useApi<FpgaInfo>("/api/fpga");
  const [selected, setSelected] = useState<string | null>(null);
  const powered = snap.power !== "off";

  return (
    <>
      <Hero />

      {/* --------------------------------------------------------- start here */}
      <section className="container-page py-20 lg:py-32">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="eyebrow">Start here</div>
            <h2 className="mt-3 text-[34px] leading-[1.1] font-semibold text-ink-900 sm:text-[44px]">Four ways into the board</h2>
          </div>
          <Link to="/docs" className="link-arrow">
            All topics <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {TEASERS.map((t, i) => (
            <Reveal key={t.to} delay={i * 90}>
              <Teaser {...t} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- live board */}
      <section className="border-t border-ink-200 bg-ink-50">
        <div className="container-page py-20 lg:py-32">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] lg:items-center">
            <Reveal>
              <div className="eyebrow">Live · {snap.design.topLevel}.v</div>
              <h2 className="mt-3 text-[34px] leading-[1.1] font-semibold text-ink-900 sm:text-[40px]">Try it right here</h2>
              <p className="mt-5 text-lg leading-relaxed text-ink-600">
                This is the actual board. Power it on, then use SW7–SW0 and SW15–SW8 as two operands — the result appears on the
                7-segment displays and the LCD.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" className={powered ? "btn-outline" : "btn-primary"} onClick={() => simulator.togglePower()}>
                  <Power className="h-4 w-4" /> {powered ? "Power off" : "Power on"}
                </button>
                <Link to="/simulator" className="btn-outline">
                  Full simulator <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
            <Reveal delay={120} className="border border-ink-200 bg-white p-2 sm:p-3">
              <Board snap={snap} selected={selected} onSelect={setSelected} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- FPGA band */}
      <section className="bg-night text-white">
        <div className="container-page grid gap-14 py-20 lg:grid-cols-2 lg:py-32">
          <Reveal>
            <div className="text-[14px] font-semibold text-brand-400">The FPGA</div>
            <h2 className="mt-3 text-[34px] leading-[1.1] font-semibold sm:text-[44px]">Cyclone IV E EP4CE115F29C7</h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/65">
              An SRAM-based FPGA built on TSMC's 60 nm low-k process, in a 780-pin FineLine BGA. On the DE2-115, 525 of its pins
              connect to the board's peripherals.
            </p>
            <Link to="/fpga" className="link-arrow mt-10 text-white hover:text-brand-400">
              Explore the device <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-px self-center bg-white/10">
            {(fpga.data?.resources.slice(0, 6) ?? FALLBACK_STATS).map((r, i) => (
              <Reveal key={r.name} delay={i * 70} className="bg-night py-7 pr-4 pl-5 sm:pl-7">
                <Stat value={r.value} label={r.name} dark />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ explore */}
      <section className="container-page py-20 lg:py-32">
        <Reveal>
          <div className="eyebrow">Peripherals</div>
          <h2 className="mt-3 text-[34px] leading-[1.1] font-semibold text-ink-900 sm:text-[44px]">Explore the board</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {EXPLORE.map((e, i) => (
            <Reveal key={e.to} delay={(i % 3) * 90}>
              <Link to={e.to} className="group block">
                <BoardCrop {...e.crop} zoomOnHover />
                <div className="mt-5 flex items-start justify-between gap-4 border-t border-ink-200 pt-5">
                  <div>
                    <h3 className="text-xl font-semibold text-ink-900 transition-colors group-hover:text-brand-600">{e.title}</h3>
                    <p className="mt-1.5 text-[15px] text-ink-600">{e.body}</p>
                  </div>
                  <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-ink-900 transition-transform duration-300 ease-out-quart group-hover:translate-x-1" />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- contributor */}
      <section id="contributor" aria-labelledby="contributor-title" className="scroll-mt-24 border-t border-ink-200 bg-ink-50">
        <div className="container-page grid gap-12 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center lg:py-28">
          <Reveal className="flex items-center gap-6 sm:gap-8">
            <img
              src={CONTRIBUTOR.photo}
              alt={`Portrait of ${CONTRIBUTOR.name}`}
              width={160}
              height={160}
              loading="lazy"
              decoding="async"
              className="h-28 w-28 shrink-0 rounded-full border border-ink-200 bg-white object-cover object-top sm:h-40 sm:w-40"
            />
            <div className="min-w-0">
              <div className="eyebrow">Built by</div>
              <h2 id="contributor-title" className="mt-2 text-[30px] leading-[1.1] font-semibold text-ink-900 sm:text-[38px]">
                {CONTRIBUTOR.name}
              </h2>
              <p className="mt-2 text-[15px] text-ink-600">{CONTRIBUTOR.role}</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="max-w-xl text-lg leading-relaxed text-ink-600">
              SILIQON is open source. The documentation, the board simulator and the Verilog designs are all in one repository —
              issues and pull requests are welcome.
            </p>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="btn-dark mt-6">
              <GitHubIcon className="h-4 w-4" /> ajsaliba/SILIQON on GitHub
            </a>
            <ul aria-label={`${CONTRIBUTOR.name} elsewhere`} className="mt-8 grid gap-px bg-ink-200 sm:grid-cols-2 lg:grid-cols-3">
              {CONTRIBUTOR.socials.map((s) => (
                <li key={s.label} className="bg-ink-50">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white"
                  >
                    <SocialIcon label={s.label} className="h-5 w-5 shrink-0 text-ink-900 transition-colors group-hover:text-brand-600" />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-ink-900">{s.label}</span>
                      <span className="block truncate text-[13px] text-ink-500">{s.handle}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- CTA */}
      <section className="border-t border-ink-200">
        <Reveal className="container-page flex flex-col items-start justify-between gap-8 py-20 lg:flex-row lg:items-center lg:py-24">
          <h2 className="max-w-2xl text-[30px] leading-[1.15] font-semibold text-ink-900 sm:text-[38px]">
            Load the test design and watch the ALU run on the board.
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link to="/simulator" className="btn-primary">
              Open simulator <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/docs/test-design" className="btn-outline">
              Read the Verilog
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */

const HERO_STATS = [
  { value: "114,480", label: "Logic elements" },
  { value: "525", label: "FPGA pins mapped" },
  { value: "432", label: "M9K memory blocks" },
  { value: "50 MHz", label: "Board clock" },
];

/**
 * Full-bleed 10 s looping video of the board running. It doesn't autoplay for
 * users who prefer reduced motion, and has a pause control (WCAG 2.2.2).
 */
function Hero() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [statsRef, statsInView] = useInView<HTMLDivElement>("0px");

  useEffect(() => {
    const v = video.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().catch(() => setPlaying(false));
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  return (
    <section className="relative isolate flex min-h-[640px] flex-col overflow-hidden bg-night text-white lg:h-[100svh] lg:max-h-[1000px]">
      <video
        ref={video}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        src={HERO_VIDEO}
        poster={HERO_POSTER}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {/* Darken the left for the headline and the bottom for the stats. */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(17,19,24,0.9)_0%,rgba(17,19,24,0.6)_45%,rgba(17,19,24,0.1)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[linear-gradient(0deg,rgba(17,19,24,0.9),transparent)]" />

      <div className="container-page flex flex-1 flex-col justify-end pt-[140px] pb-10 lg:pb-14">
        <div className="max-w-3xl">
          <div className="animate-rise text-[14px] font-semibold text-white/70">Terasic DE2-115 · Cyclone IV E</div>
          <h1
            className="animate-rise mt-5 text-[42px] leading-[1.04] font-semibold sm:text-[60px] lg:text-[72px]"
            style={{ animationDelay: "80ms" }}
          >
            The DE2-115 FPGA board, in your browser
          </h1>
          <p className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-white/75 sm:text-xl" style={{ animationDelay: "160ms" }}>
            A digital twin built on a real photograph of the board — every switch, key, LED, display and pin documented and live.
          </p>
          <div className="animate-rise mt-10 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <Link to="/simulator" className="btn-primary">
              Launch the simulator <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/docs" className="btn-light-outline">
              Read the documentation
            </Link>
          </div>
        </div>

        <div className="mt-16 flex items-end justify-between gap-6 border-t border-white/20 pt-8 lg:mt-24">
          <div ref={statsRef} className="grid flex-1 grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
            {HERO_STATS.map((s, i) => (
              <div key={s.label} className="animate-rise" style={{ animationDelay: `${320 + i * 80}ms` }}>
                <Stat value={s.value} label={s.label} start={statsInView} dark />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause background video" : "Play background video"}
            className="grid h-11 w-11 shrink-0 place-items-center border border-white/30 text-white transition-colors hover:border-white hover:bg-white/10"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}

/** A figure that counts up when it scrolls into view, with its label below. */
function Stat({ value, label, start, dark = false }: { value: string; label: string; start?: boolean; dark?: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const text = useCountUp(value, start ?? inView);
  return (
    <div ref={ref}>
      <div className={`font-mono text-[30px] leading-none font-semibold tracking-[-0.02em] sm:text-[36px] ${dark ? "text-white" : "text-ink-900"}`}>
        {text}
      </div>
      <div className={`mt-3 text-[14px] ${dark ? "text-white/60" : "text-ink-500"}`}>{label}</div>
    </div>
  );
}

const FALLBACK_STATS = [
  { name: "Logic elements (LEs)", value: "114,480" },
  { name: "Logic array blocks (16 LEs each)", value: "7,155" },
  { name: "M9K memory blocks", value: "432" },
  { name: "Embedded memory", value: "3,888 Kbits" },
  { name: "Embedded 18 × 18 multipliers", value: "266" },
  { name: "General-purpose PLLs", value: "4" },
];

function Teaser({ to, meta, title, crop }: (typeof TEASERS)[number]) {
  return (
    <Link to={to} className="group block">
      <BoardCrop {...crop} zoomOnHover />
      <div className="meta mt-5">{meta.join(" · ")}</div>
      <h3 className="mt-2 text-[18px] leading-snug font-semibold text-ink-900 transition-colors group-hover:text-brand-600">{title}</h3>
    </Link>
  );
}
