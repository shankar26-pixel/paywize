"use client";

import { useEffect, useState } from "react";

/** Eases a number from 0 to `value` once on mount, and again whenever `value` changes. */
export function useCountUp(value: number, ms = 1200) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setN(value), 0);
      return () => clearTimeout(t);
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / ms, 1);
      setN(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return n;
}

/** Indian digit grouping, fixed decimals. The decimals come back separately so they can be dimmed. */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  dim = "text-ink-3",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  dim?: string;
}) {
  const n = useCountUp(value);
  const [whole, frac] = n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).split(".");
  const final = value.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span aria-label={`${prefix}${final}${suffix}`} className="tabular-nums">
      <span aria-hidden="true">
        {prefix}
        {whole}
        {suffix ? (
          <>
            {frac ? `.${frac}` : ""}
            <span className={dim}>{suffix}</span>
          </>
        ) : (
          frac && <span className={dim}>.{frac}</span>
        )}
      </span>
    </span>
  );
}
