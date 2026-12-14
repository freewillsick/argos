import { formatPct } from "@/lib/format";
import type { Cluster, Holder, TokenSnapshot } from "@/lib/types";

export type FlagTone = "bad" | "warn" | "good" | "neutral";

export type Flag = {
  id: string;
  label: string;
  tone: FlagTone;
};

export type VerdictTone = "bundled" | "rugged" | "watch" | "clean";

export type Verdict = {
  tone: VerdictTone;
  line: string;
  flags: Flag[];
};

const QUIET_MCAP = 1_000;

export function topWalletPct(holders: Holder[]): number | null {
  const wallets = holders.filter(
    (holder) => holder.kind !== "AMM" && holder.kind !== "LOCKER",
  );
  if (wallets.length === 0) return null;
  return wallets
    .slice(0, 10)
    .reduce((sum, holder) => sum + holder.pct, 0);
}

export function priceDrawdown(candles: TokenSnapshot["candles"]): number | null {
  if (candles.length === 0) return null;
  let high = 0;
  for (const candle of candles) {
    if (candle.h > high) high = candle.h;
  }
  const last = candles[candles.length - 1]!.c;
  if (high <= 0) return null;
  return (high - last) / high;
}

function authorityFlag(
  id: string,
  label: string,
  present: string | null,
): Flag {
  if (present) {
    return { id, label: `${label} still on`, tone: "bad" };
  }
  return { id, label: `${label} revoked`, tone: "good" };
}

function lpFlag(snapshot: TokenSnapshot): Flag {
  const pct = snapshot.liquidity.lpLockedPct;
  if (snapshot.liquidity.burned) {
    const shown = pct == null ? "100%" : formatPct(pct);
    return { id: "lp", label: `LP ${shown} burned`, tone: "good" };
  }
  if (pct == null) {
    return { id: "lp", label: "LP lock unknown", tone: "neutral" };
  }
  if (pct <= 1) return { id: "lp", label: "LP unlocked", tone: "bad" };
  if (pct >= 99) return { id: "lp", label: `LP ${formatPct(pct)} locked`, tone: "good" };
  if (pct >= 50) return { id: "lp", label: `LP ${formatPct(pct)} locked`, tone: "warn" };
  return { id: "lp", label: `LP ${formatPct(pct)} locked`, tone: "bad" };
}

function creatorFlag(snapshot: TokenSnapshot): Flag {
  const { balancePct, sold } = snapshot.creator;
  if (sold) return { id: "creator", label: "Creator sold", tone: "warn" };
  if (balancePct == null) {
    return { id: "creator", label: "Creator balance unknown", tone: "neutral" };
  }
  if (balancePct < 0.05) {
    return { id: "creator", label: "Creator holds none", tone: "neutral" };
  }
  const tone: FlagTone = balancePct >= 5 ? "bad" : "warn";
  return {
    id: "creator",
    label: `Creator holds ${formatPct(balancePct)}`,
    tone,
  };
}

function bundleFlag(cluster: Cluster): Flag {
  return {
    id: "bundle",
    label: `Bundled: ${formatPct(cluster.totalPct)} held by ${cluster.walletCount} linked wallets`,
    tone: "bad",
  };
}

/** A cluster we are willing to say out loud. Over-100% or undrawable mega-networks are not. */
export function usableCluster(cluster: Cluster | null): Cluster | null {
  if (!cluster) return null;
  if (cluster.totalPct < 1 || cluster.totalPct > 100) return null;
  if (cluster.nodes.length === 0 && cluster.walletCount > 400) return null;
  return cluster;
}

export function verdictFor(snapshot: TokenSnapshot): Verdict {
  const cluster = usableCluster(snapshot.cluster);
  const drawdown = priceDrawdown(snapshot.candles);
  const top10 = topWalletPct(snapshot.holdersTop);
  const bundled = cluster != null && cluster.totalPct >= 8;
  const cliff =
    drawdown != null &&
    drawdown >= 0.9 &&
    (snapshot.creator.sold === true ||
      (snapshot.creator.balancePct != null && snapshot.creator.balancePct < 0.05) ||
      (top10 != null && top10 >= 30) ||
      (snapshot.liquidity.lpLockedPct != null && snapshot.liquidity.lpLockedPct < 50));

  let tone: VerdictTone = "clean";
  let line =
    "Nothing obvious is wrong. Authorities are revoked, and no linked cluster shows up.";

  if (bundled && cluster && drawdown != null && drawdown >= 0.85) {
    tone = "rugged";
    line = `Bundled, and down ${formatPct(drawdown * 100)} from the high. ${formatPct(cluster.totalPct)} sits with ${cluster.walletCount} linked wallets.`;
  } else if (bundled && cluster) {
    tone = "bundled";
    line = `Bundled. ${formatPct(cluster.totalPct)} is held by ${cluster.walletCount} linked wallets.`;
  } else if (cliff && drawdown != null) {
    tone = "rugged";
    line = `This looks rugged. Price is down ${formatPct(drawdown * 100)} from the high.`;
  } else if (snapshot.authorities.mintAuthority) {
    tone = "watch";
    line = "Mint authority is still on. More supply can be created.";
  } else if (snapshot.authorities.freezeAuthority) {
    tone = "watch";
    line = "Freeze authority is still on. Transfers can be frozen.";
  } else if (top10 != null && top10 >= 35 && cluster && cluster.totalPct >= 4) {
    tone = "watch";
    line = `Top 10 wallets hold ${formatPct(top10)}, and ${formatPct(cluster.totalPct)} sits in ${cluster.walletCount} linked wallets.`;
  } else if (top10 != null && top10 >= 35) {
    tone = "watch";
    line = `No linked bundle stands out, but the top 10 wallets hold ${formatPct(top10)}.`;
  } else if (cluster && cluster.totalPct >= 4) {
    tone = "watch";
    line = `A smaller linked group holds ${formatPct(cluster.totalPct)}. Not a pile, still worth a look.`;
  }

  const flags: Flag[] = [];
  if (cluster && cluster.totalPct >= 8) flags.push(bundleFlag(cluster));
  else if (cluster && cluster.totalPct >= 4) {
    flags.push({
      id: "bundle",
      label: `Linked: ${formatPct(cluster.totalPct)} in ${cluster.walletCount} wallets`,
      tone: "warn",
    });
  }
  const mint = authorityFlag(
    "mint",
    "Mint authority",
    snapshot.authorities.mintAuthority,
  );
  const freeze = authorityFlag(
    "freeze",
    "Freeze authority",
    snapshot.authorities.freezeAuthority,
  );
  if (!snapshot.authorities.mintAuthority && !snapshot.authorities.freezeAuthority) {
    flags.push({ id: "authorities", label: "Mint and freeze revoked", tone: "good" });
  } else {
    flags.push(mint);
    if (snapshot.authorities.freezeAuthority || flags.length < 3) flags.push(freeze);
  }
  flags.push(lpFlag(snapshot));
  flags.push(creatorFlag(snapshot));

  return { tone, line, flags: flags.slice(0, 4) };
}

export { QUIET_MCAP };
