import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { REPO_URL } from "../../lib/project";
import { GitHubIcon } from "../ui/SocialIcon";
import { Logo } from "./Logo";

const LINKS = [
  { to: "/simulator", label: "Simulator" },
  { to: "/fpga", label: "Cyclone IV E" },
  { to: "/docs", label: "Documentation", match: "/docs/" },
  { to: "/docs/pins", label: "Pin explorer" },
  { to: "/docs/test-design", label: "Verilog designs" },
];

/** Header height; pages with sticky columns offset by this (top-[72px]). */
export const HEADER_H = 72;

/**
 * Single-row header. On the home page it floats transparently over the hero
 * video and turns solid once the page scrolls; everywhere else it is a sticky
 * white bar. Below lg the links collapse into a full-width menu.
 */
export function Navbar() {
  const { pathname } = useLocation();
  const home = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const overlay = home && !scrolled && !open;
  const isActive = (to: string, match?: string) =>
    match ? pathname.startsWith(match) && !LINKS.some((l) => l.to !== to && pathname === l.to) : pathname === to;

  return (
    <header
      className={`${home ? "fixed" : "sticky"} inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        overlay ? "border-white/15" : "border-ink-200"
      }`}
    >
      {/* The blur lives on its own layer: backdrop-filter on the header itself
          would become the containing block of the fixed mobile menu and collapse it. */}
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 bg-white/95 backdrop-blur-md transition-opacity duration-300 ${overlay ? "opacity-0" : "opacity-100"}`}
      />
      <div className="container-page flex items-center justify-between gap-8" style={{ height: HEADER_H }}>
        <Link to="/" aria-label="SILIQON home" className="shrink-0">
          <Logo tone={overlay ? "light" : "dark"} />
        </Link>

        <nav aria-label="Main" className="hidden h-full items-center gap-1 lg:flex">
          {LINKS.map(({ to, label, match }) => {
            const active = isActive(to, match);
            return (
              <NavLink
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={`group relative flex h-full items-center px-3.5 text-[15px] font-medium transition-colors ${
                  overlay ? "text-white/85 hover:text-white" : active ? "text-ink-900" : "text-ink-600 hover:text-ink-900"
                }`}
              >
                {label}
                <span
                  className={`absolute inset-x-3.5 bottom-0 h-[2px] origin-left transition-transform duration-300 ease-out-quart ${
                    overlay ? "bg-white" : "bg-brand-500"
                  } ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                />
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="SILIQON on GitHub (opens in a new tab)"
            title="View the source on GitHub"
            className={`grid h-10 w-10 place-items-center transition-colors ${
              overlay ? "text-white/85 hover:text-white" : "text-ink-600 hover:text-ink-900"
            }`}
          >
            <GitHubIcon className="h-5 w-5" />
          </a>
          <Link to="/simulator" className={`hidden h-10 px-5 text-[14px] sm:inline-flex ${overlay ? "btn-light" : "btn-primary"}`}>
            Open simulator <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            className={`grid h-10 w-10 place-items-center lg:hidden ${overlay ? "text-white" : "text-ink-900"}`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="animate-fade fixed inset-x-0 bottom-0 overflow-y-auto border-t border-ink-200 bg-white lg:hidden"
          style={{ top: HEADER_H }}
        >
          <ul className="container-page py-4">
            {LINKS.map(({ to, label, match }, i) => (
              <li key={to} className="animate-rise border-b border-ink-100" style={{ animationDelay: `${40 * i}ms` }}>
                <Link
                  to={to}
                  aria-current={isActive(to, match) ? "page" : undefined}
                  className="flex items-center justify-between py-4 text-[20px] font-semibold text-ink-900 aria-[current=page]:text-brand-600"
                >
                  {label} <ArrowRight className="h-5 w-5 text-ink-400" />
                </Link>
              </li>
            ))}
            <li className="animate-rise border-b border-ink-100" style={{ animationDelay: `${40 * LINKS.length}ms` }}>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-4 text-[20px] font-semibold text-ink-900"
              >
                <span className="flex items-center gap-3">
                  <GitHubIcon className="h-5 w-5" /> Source on GitHub
                </span>
                <ArrowUpRight className="h-5 w-5 text-ink-400" />
              </a>
            </li>
          </ul>
          <div className="container-page pb-8">
            <Link to="/simulator" className="btn-primary w-full">
              Open simulator <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
