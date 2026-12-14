"use client";

import { useLayoutEffect, useState } from "react";

import { formatPct } from "@/lib/format";

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);

  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const start = performance.now();
    const duration = 680;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setShown(value * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className="inline-grid">
      <span className="invisible col-start-1 row-start-1">{formatPct(value)}</span>
      <span className="col-start-1 row-start-1 tabular-nums">{formatPct(shown)}</span>
    </span>
  );
}
