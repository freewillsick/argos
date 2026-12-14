import { formatPct, formatUsd } from "@/lib/format";
import type { Candle, Trade } from "@/lib/types";

export type ChartMarker = {
  t: number;
  kind: "launch" | "ath" | "drop" | "trade";
  label: string;
};

export type VolumeRead = {
  suspicious: boolean;
  /** True when the check could not be run on this fixture. */
  todo: boolean;
  note: string;
};

export function chartMarkers(candles: Candle[], trades: Trade[]): ChartMarker[] {
  if (candles.length === 0) return [];
  const first = candles[0]!;
  const markers: ChartMarker[] = [
    { t: first.t, kind: "launch", label: "Launch" },
  ];

  let ath = first;
  let drop = first;
  let dropScore = 0;
  for (const candle of candles) {
    if (candle.h > ath.h) ath = candle;
    const fall = candle.o > 0 ? (candle.o - candle.c) / candle.o : 0;
    if (fall > dropScore) {
      dropScore = fall;
      drop = candle;
    }
  }
  if (ath.t !== first.t) {
    markers.push({ t: ath.t, kind: "ath", label: "High" });
  }
  if (drop.t !== first.t && drop.t !== ath.t && dropScore >= 0.2) {
    markers.push({
      t: drop.t,
      kind: "drop",
      label: `Drop ${formatPct(dropScore * 100)}`,
    });
  }

  const notable = trades
    .filter((trade) => trade.usd >= 1_000)
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 3);
  for (const trade of notable) {
    markers.push({
      t: trade.t,
      kind: "trade",
      label: `${trade.side === "buy" ? "Buy" : "Sell"} ${formatUsd(trade.usd)}`,
    });
  }
  return markers;
}

/**
 * A few candles carrying most of the volume is a hint, not proof of a fake chart.
 * Falls back to anomalous trades when candle volume is missing.
 */
export function volumeRead(candles: Candle[], trades: Trade[]): VolumeRead {
  const total = candles.reduce((sum, candle) => sum + Math.max(candle.v, 0), 0);
  if (candles.length >= 12 && total > 0) {
    const ranked = [...candles].sort((a, b) => b.v - a.v);
    const busiestCount = Math.max(1, Math.round(candles.length * 0.05));
    let busiest = 0;
    for (let i = 0; i < busiestCount; i += 1) busiest += ranked[i]!.v;
    const share = busiest / total;
    const single = ranked[0]!.v / total;
    if (single >= 0.35 || share >= 0.55) {
      return {
        suspicious: true,
        todo: false,
        note: `The busiest ${busiestCount === 1 ? "candle carries" : `${busiestCount} candles carry`} ${formatPct(share * 100)} of recorded volume. That’s a concentration flag, not proof the chart is fake.`,
      };
    }
    return {
      suspicious: false,
      todo: false,
      note: "Volume is spread across the life of the pool. Nothing in these candles looks like one print did all the work.",
    };
  }

  const traded = trades.reduce((sum, trade) => sum + trade.usd, 0);
  const anomalous = trades
    .filter((trade) => trade.anomalous)
    .reduce((sum, trade) => sum + trade.usd, 0);
  if (trades.length >= 20 && traded > 0 && anomalous / traded >= 0.4) {
    return {
      suspicious: true,
      todo: false,
      note: `${formatPct((anomalous / traded) * 100)} of the last ${trades.length} trades are flagged anomalous by GeckoTerminal. Worth a closer look. Not proof of a wash.`,
    };
  }

  return {
    suspicious: false,
    todo: true,
    note: "TODO: candle volume wasn’t rich enough to judge concentration. A paid trade feed (Birdeye or Helius) would cover the whole life of the pool, not the last few hundred swaps.",
  };
}
