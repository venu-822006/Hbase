import { useEffect, useRef, useState } from "react";

/**
 * Smoothly interpolates displayed numeric KPIs over 500ms ease-out-cubic,
 * respecting prefers-reduced-motion and avoiding layout jitter via tabular-nums.
 */
export default function AnimatedNumber({
  value = 0,
  duration = 500,
  formatter = (n) => Math.round(n).toLocaleString("en-IN"),
  className = "",
  style,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    if (prefersReduced) {
      prevRef.current = target;
      return;
    }

    const startVal = prevRef.current;
    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (target - startVal) * eased;
      setDisplay(current);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevRef.current = target;
    };
  }, [target, duration, prefersReduced]);

  const rendered = prefersReduced ? target : display;

  return (
    <span className={`tabular-num ${className}`.trim()} style={style}>
      {formatter(rendered)}
    </span>
  );
}
