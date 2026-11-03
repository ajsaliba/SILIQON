import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

/** True once the element has scrolled into view; it never goes back to false. */
export function useInView<T extends Element>(margin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, margin]);
  return [ref, inView] as const;
}

/** Fades and lifts its content in when it enters the viewport (see [data-reveal] in index.css). */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref}
      data-reveal=""
      data-shown={inView ? "" : undefined}
      className={className}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const NUMBER = /^([^\d]*)([\d,]*\.?\d+)(.*)$/;

/**
 * Counts the number inside `value` (e.g. "114,480" or "3,888 Kbits") up from
 * zero once `start` is true, keeping its separators, decimals and suffix.
 */
export function useCountUp(value: string, start: boolean, duration = 1400) {
  // Start from zero so the final figure never flashes before the count begins.
  const [text, setText] = useState(() => (NUMBER.test(value) && !reducedMotion() ? value.replace(NUMBER, (_, pre: string, _n, post: string) => `${pre}0${post}`) : value));
  useEffect(() => {
    const m = value.match(NUMBER);
    if (!m || reducedMotion()) {
      setText(value);
      return;
    }
    if (!start) return;
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ""));
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const grouped = num.includes(",");
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      const n = (target * eased).toFixed(decimals);
      setText(pre + (grouped ? Number(n).toLocaleString("en-US", { minimumFractionDigits: decimals }) : n) + post);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, start, duration]);
  return text;
}
