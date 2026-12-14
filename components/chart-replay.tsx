"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ChartMarker } from "@/lib/analysis/chart";
import { formatClock, formatUsd } from "@/lib/format";
import type { Candle } from "@/lib/types";

export function ChartReplay({
  candles,
  markers,
  resolution,
}: {
  candles: Candle[];
  markers: ChartMarker[];
  resolution: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(() => Math.max(candles.length - 1, 0));
  const [playing, setPlaying] = useState(false);
  const [width, setWidth] = useState(0);
  const [themeTick, setThemeTick] = useState(0);
  const height = 280;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => setWidth(wrap.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setThemeTick((tick) => tick + 1));
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width < 40 || candles.length < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const view = candles.slice(0, index + 1);
    if (view.length < 2) return;
    let min = Infinity;
    let max = -Infinity;
    for (const candle of candles) {
      if (candle.l < min) min = candle.l;
      if (candle.h > max) max = candle.h;
    }
    const span = max - min || 1;
    const padX = 8;
    const padY = 16;
    const start = candles[0]!.t;
    const end = candles[candles.length - 1]!.t;
    const timeSpan = end - start || 1;
    const xOf = (t: number) => padX + ((t - start) / timeSpan) * (width - padX * 2);
    const yOf = (price: number) =>
      padY + (1 - (price - min) / span) * (height - padY * 2);

    const root = getComputedStyle(document.documentElement);
    const foreground = root.getPropertyValue("--foreground").trim() || "#f4f6f2";
    const brand = root.getPropertyValue("--chart-fill").trim() || "oklch(0.32 0.05 136)";
    const playhead = root.getPropertyValue("--playhead").trim() || "rgb(255 255 255 / 0.45)";

    const plot = () => {
      view.forEach((candle, i) => {
        const x = xOf(candle.t);
        const y = yOf(candle.c);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
    };
    ctx.beginPath();
    plot();
    ctx.lineTo(xOf(view[view.length - 1]!.t), height - padY);
    ctx.lineTo(xOf(view[0]!.t), height - padY);
    ctx.closePath();
    ctx.fillStyle = brand;
    ctx.fill();

    ctx.beginPath();
    plot();
    ctx.strokeStyle = foreground;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = "round";
    ctx.stroke();

    const playX = xOf(view[view.length - 1]!.t);
    ctx.beginPath();
    ctx.moveTo(playX, padY);
    ctx.lineTo(playX, height - padY);
    ctx.strokeStyle = playhead;
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [candles, index, width, themeTick]);

  useEffect(() => {
    if (!playing || candles.length < 2) return;
    const from = indexRef.current >= candles.length - 1 ? 0 : indexRef.current;
    if (from === 0) setIndex(0);
    const start = performance.now();
    const ms = Math.max(2_800, ((candles.length - 1 - from) / candles.length) * 11_000);
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const next = Math.round(from + t * (candles.length - 1 - from));
      setIndex(next);
      if (t < 1) frame = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, candles.length]);

  if (candles.length < 2) {
    return (
      <p className="text-sm text-muted-foreground">
        No price candles in this snapshot, so there is nothing to replay.
      </p>
    );
  }

  const current = candles[Math.min(index, candles.length - 1)]!;
  const startT = candles[0]!.t;
  const endT = candles[candles.length - 1]!.t;
  const span = endT - startT || 1;

  return (
    <div ref={wrapRef} className="surface flex flex-col gap-4 p-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-mono text-2xl font-medium tracking-[-0.03em] tabular-nums">
          {formatUsd(current.c)}
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {resolution ? `${resolution} · ` : ""}
          {formatClock(current.t)}
        </p>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="h-[280px] w-full"
        />
        {markers.map((marker) => {
          const left = ((marker.t - startT) / span) * 100;
          const reached = marker.t <= current.t;
          if (left < 0 || left > 100) return null;
          return (
            <span
              key={`${marker.kind}-${marker.t}-${marker.label}`}
              className="pointer-events-none absolute top-2 size-2 -translate-x-1/2 rounded-full"
              style={{
                left: `${left}%`,
                background: reached ? "var(--foreground)" : "var(--marker-idle)",
              }}
            />
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          aria-pressed={playing}
          onClick={() => {
            if (playing) {
              setPlaying(false);
              return;
            }
            if (indexRef.current >= candles.length - 1) {
              indexRef.current = 0;
              setIndex(0);
            }
            setPlaying(true);
          }}
        >
          <span className={playing ? undefined : "pl-0.5"}>{playing ? "Pause" : "Play"}</span>
        </Button>
        <label className="flex min-h-11 flex-1 items-center">
          <span className="sr-only">Scrub through the token’s life</span>
          <input
            type="range"
            min={0}
            max={candles.length - 1}
            value={index}
            onChange={(event) => {
              setPlaying(false);
              setIndex(Number(event.target.value));
            }}
            className="h-11 w-full accent-[var(--brand)]"
          />
        </label>
      </div>
      {markers.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {markers.map((marker) => (
            <li key={`${marker.kind}-${marker.t}-${marker.label}`}>
              <button
                type="button"
                className="flex h-11 items-center gap-2 rounded-full bg-muted px-3 text-left text-sm"
                onClick={() => {
                  const next = candles.findIndex((candle) => candle.t >= marker.t);
                  setPlaying(false);
                  setIndex(next < 0 ? candles.length - 1 : next);
                }}
              >
                <span>{marker.label}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatClock(marker.t)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
