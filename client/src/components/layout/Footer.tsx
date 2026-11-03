import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "./Logo";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: "Experience the board",
    links: [
      ["Interactive simulator", "/simulator"],
      ["SILIQON test design", "/docs/test-design"],
      ["Using the simulator", "/docs/simulator-guide"],
    ],
  },
  {
    title: "The FPGA",
    links: [
      ["Cyclone IV E overview", "/fpga"],
      ["I/O banks and ball map", "/fpga#banks"],
      ["Configuration", "/docs/configuration"],
    ],
  },
  {
    title: "Reference",
    links: [
      ["Board documentation", "/docs/overview"],
      ["Pin explorer", "/docs/pins"],
      ["Reference demonstrations", "/docs/demonstrations"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-night text-white">
      <div className="container-page grid gap-14 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:py-20">
        <div>
          <Logo tone="light" />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/60">
            An FPGA gaming project for the Terasic DE2-115: documentation and a browser simulator of the board.
          </p>
          <Link to="/simulator" className="btn-light mt-8">
            Open simulator <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-10 sm:grid-cols-3">
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <div className="text-[14px] font-semibold text-white">{c.title}</div>
              <ul className="mt-5 space-y-3">
                {c.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="link-underline text-[15px] text-white/60 transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-6 text-[13px] text-white/45 lg:flex-row lg:items-center lg:justify-between">
          <span>© {new Date().getFullYear()} SILIQON</span>
          <span>
            Board photo and data: Terasic DE2-115 User Manual and System CD. DE2-115 and Cyclone are trademarks of their respective owners.
          </span>
        </div>
      </div>
    </footer>
  );
}
