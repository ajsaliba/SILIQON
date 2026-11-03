/**
 * SILIQON logo. The mark is a chip die with the pin-1 corner chamfered, holding
 * the Q of the name; the wordmark sits beside it. The light tone is for dark
 * backgrounds such as the home-page video.
 */
export function Logo({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  const die = tone === "light" ? "#ffffff" : "#151619";
  const ring = tone === "light" ? "#151619" : "#ffffff";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
        <path d="M7 1h24v30H1V7z" fill={die} className="transition-[fill] duration-300" />
        <circle cx="16" cy="16" r="6.5" fill="none" stroke={ring} strokeWidth="3" className="transition-[stroke] duration-300" />
        <path d="M19.5 19.5 25 25" stroke="#1c69d4" strokeWidth="3.4" />
      </svg>
      <span
        className={`text-[19px] leading-none font-bold tracking-[0.08em] transition-colors duration-300 ${tone === "light" ? "text-white" : "text-ink-900"}`}
      >
        SILIQON
      </span>
    </span>
  );
}
