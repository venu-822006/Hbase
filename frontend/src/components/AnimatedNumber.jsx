import { useEffect, useRef, useState } from "react";

/**
 * Smoothly interpolates displayed numeric KPIs using ease-out cubic motion.
 * Tracks progress exclusively in RAF callbacks so React StrictMode double-invocations
 * never skip the initial count-up animation.
 */
export default function AnimatedNumber({
  value = 0,
  duration = 460,
  formatter = (n) => Math.round(n).toLocaleString("en-IN"),
  className = "",
  style,
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const [display, setDisplay] = useState(prefersReduced ? target : 0);
  const currentRef = useRef(prefersReduced ? target : 0);

  useEffect(() => {
    if (prefersReduced) {
      currentRef.current = target;
      return;
    }

    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.0001) {
      return;
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = startVal + (target - startVal) * eased;
      currentRef.current = nextVal;
      setDisplay(nextVal);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration, prefersReduced]);

  const rendered = prefersReduced ? target : display;

  return (
    <span className={`tabular-num ${className}`.trim()} style={style}>
      {formatter(rendered)}
    </span>
  );
}
