import { formatPct } from "@/lib/format";
import type { Cluster, Holder, TokenSnapshot } from "@/lib/types";

export type FlagTone = "bad" | "warn" | "good" | "neutral";

export type Flag = {
  id: string;
  label: string;
  tone: FlagTone;
};

export type VerdictTone = "bundled" | "rugged" | "watch" | "clean";

export type RiskLevel = "red" | "amber" | "green";

export type VerdictReason = {
  text: string;
  tone: FlagTone;
};

export type TokenAssessment = {
  level: RiskLevel;
  /** Short headline. Never the word “safe”. */
  headline: string;
  /** 0–100. Higher means more risk. */
  score: number;
  reasons: VerdictReason[];
  tone: VerdictTone;
};

export type Verdict = TokenAssessment & {
  /** Same words as `headline`, kept for older call sites. */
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

type ReasonDraft = VerdictReason & { weight: number };

function pushReason(list: ReasonDraft[], reason: ReasonDraft) {
  if (list.some((item) => item.text === reason.text)) return;
  list.push(reason);
}

/**
 * One place for the token-page answer.
 *
 * Score starts at 0 and adds points. A linked network is ignored when its
 * holding figure is under 1% or over 100% (RugCheck sometimes sums past the
 * supply). “LP burned” is only the burned flag, not a lock. “Creator sold”
 * is only a recorded sell from the creator wallet.
 *
 * Headlines, in order: Rugged, Likely rug / high risk, Bundled, Caution,
 * No major red flags. The word “safe” is never used.
 */
export function assessToken(snapshot: TokenSnapshot): TokenAssessment {
  const cluster = usableCluster(snapshot.cluster);
  const drawdown = priceDrawdown(snapshot.candles);
  const top10 = topWalletPct(snapshot.holdersTop);
  const lpPct = snapshot.liquidity.lpLockedPct;
  const burned = snapshot.liquidity.burned === true;
  const lpOpen = !burned && lpPct != null && lpPct < 5;
  const lpThin = !burned && lpPct != null && lpPct < 50;
  const bundledHard = cluster != null && cluster.totalPct >= 8;
  const mintOn = snapshot.authorities.mintAuthority != null;
  const freezeOn = snapshot.authorities.freezeAuthority != null;
  const creatorSold = snapshot.creator.sold === true;
  const creatorHeavy =
    snapshot.creator.balancePct != null && snapshot.creator.balancePct >= 5;
  const dangers = snapshot.risks.filter((risk) => risk.level.toLowerCase() === "danger");
  const warns = snapshot.risks.filter((risk) => risk.level.toLowerCase() === "warn");

  let score = 0;
  if (drawdown != null) {
    if (drawdown >= 0.9) score += 34;
    else if (drawdown >= 0.8) score += 26;
    else if (drawdown >= 0.65) score += 12;
    else if (drawdown >= 0.5) score += 6;
  }
  if (lpOpen) score += 28;
  else if (lpThin) score += 14;
  if (top10 != null) {
    if (top10 >= 70) score += 24;
    else if (top10 >= 50) score += 14;
    else if (top10 >= 35) score += 8;
  }
  if (cluster) {
    if (cluster.totalPct >= 15) score += 24;
    else if (cluster.totalPct >= 8) score += 16;
    else if (cluster.totalPct >= 4) score += 8;
  }
  if (bundledHard && drawdown != null && drawdown >= 0.85) score += 18;
  if (mintOn) score += 22;
  if (freezeOn) score += 14;
  if (creatorSold) score += 12;
  else if (creatorHeavy) score += 10;
  score += Math.min(dangers.length, 2) * 10;
  score += Math.min(warns.length, 2) * 4;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const rugged =
    (drawdown != null && drawdown >= 0.85 && bundledHard) ||
    (drawdown != null && drawdown >= 0.7 && lpOpen && (top10 ?? 0) >= 50) ||
    (drawdown != null &&
      drawdown >= 0.9 &&
      ((top10 ?? 0) >= 40 || lpOpen || creatorSold));

  let level: RiskLevel;
  let headline: string;
  let tone: VerdictTone;
  if (rugged) {
    level = "red";
    headline = "Rugged";
    tone = "rugged";
  } else if (score >= 60) {
    level = "red";
    headline = "Likely rug / high risk";
    tone = "rugged";
  } else if (bundledHard && cluster) {
    level = "amber";
    headline = `Bundled: ${cluster.walletCount.toLocaleString("en-US")} wallets hold ${formatPct(cluster.totalPct)}`;
    tone = "bundled";
  } else if (score >= 25) {
    level = "amber";
    headline = "Caution";
    tone = "watch";
  } else {
    level = "green";
    headline = "No major red flags";
    tone = "clean";
  }

  const drafts: ReasonDraft[] = [];
  if (cluster && cluster.totalPct >= 4) {
    pushReason(drafts, {
      weight: 40 + cluster.totalPct,
      tone: cluster.totalPct >= 8 ? "bad" : "warn",
      text: `${formatPct(cluster.totalPct)} sits in ${cluster.walletCount.toLocaleString("en-US")} linked wallets`,
    });
  }
  if (top10 != null && top10 >= 35) {
    pushReason(drafts, {
      weight: top10,
      tone: top10 >= 60 ? "bad" : "warn",
      text: `Top 10 wallets hold ${formatPct(top10)}`,
    });
  }
  if (lpOpen) {
    pushReason(drafts, { weight: 95, tone: "bad", text: "LP is unlocked" });
  } else if (burned && lpPct != null) {
    pushReason(drafts, {
      weight: level === "green" ? 28 : 6,
      tone: "good",
      text: `LP ${formatPct(lpPct)} burned`,
    });
  } else if (lpPct != null && lpPct >= 99) {
    pushReason(drafts, {
      weight: level === "green" ? 26 : 6,
      tone: "good",
      text: `LP ${formatPct(lpPct)} locked`,
    });
  } else if (lpThin && lpPct != null) {
    pushReason(drafts, {
      weight: 50,
      tone: "warn",
      text: `LP only ${formatPct(lpPct)} locked`,
    });
  }
  if (drawdown != null && drawdown >= 0.5) {
    pushReason(drafts, {
      weight: drawdown * 100,
      tone: drawdown >= 0.8 ? "bad" : "warn",
      text: `Down ${formatPct(drawdown * 100)} from the high`,
    });
  }
  if (!mintOn && !freezeOn) {
    pushReason(drafts, {
      weight: level === "green" ? 30 : 5,
      tone: "good",
      text: "Mint and freeze revoked",
    });
  } else {
    if (mintOn) {
      pushReason(drafts, { weight: 88, tone: "bad", text: "Mint authority is still on" });
    }
    if (freezeOn) {
      pushReason(drafts, { weight: 80, tone: "bad", text: "Freeze authority is still on" });
    }
  }
  if (creatorSold) {
    pushReason(drafts, { weight: 70, tone: "warn", text: "Creator sold into the pool" });
  } else if (creatorHeavy && snapshot.creator.balancePct != null) {
    pushReason(drafts, {
      weight: 65,
      tone: "bad",
      text: `Creator still holds ${formatPct(snapshot.creator.balancePct)}`,
    });
  }
  for (const risk of dangers.slice(0, 2)) {
    if (/top 10/i.test(risk.name) && top10 != null && top10 >= 35) continue;
    pushReason(drafts, { weight: 60, tone: "bad", text: risk.name });
  }
  if (snapshot.pump) {
    pushReason(drafts, {
      weight: 4,
      tone: snapshot.pump.graduated ? "good" : "warn",
      text: snapshot.pump.graduated
        ? "Graduated off the bonding curve"
        : `Bonding curve ${Math.round(snapshot.pump.progressPct)}%`,
    });
  }
  if (!cluster || cluster.totalPct < 4) {
    pushReason(drafts, {
      weight: level === "green" ? 24 : 3,
      tone: "good",
      text: "No linked bundle stands out",
    });
  }

  const ranked =
    level === "green"
      ? [
          ...drafts.filter((item) => item.tone !== "good").sort((a, b) => b.weight - a.weight).slice(0, 1),
          ...drafts.filter((item) => item.tone === "good").sort((a, b) => b.weight - a.weight),
        ]
      : drafts
          .filter((item) => item.tone !== "good")
          .sort((a, b) => b.weight - a.weight);

  const reasons = ranked.slice(0, 4).map(({ text, tone: reasonTone }) => ({
    text,
    tone: reasonTone,
  }));
  if (reasons.length < 2) {
    for (const item of drafts.filter((entry) => entry.tone === "good")) {
      if (reasons.length >= 2) break;
      if (reasons.some((reason) => reason.text === item.text)) continue;
      reasons.push({ text: item.text, tone: item.tone });
    }
  }

  return { level, headline, score, reasons: reasons.slice(0, 4), tone };
}

export function verdictFor(snapshot: TokenSnapshot): Verdict {
  const assessment = assessToken(snapshot);
  const cluster = usableCluster(snapshot.cluster);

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

  return {
    ...assessment,
    line: assessment.headline,
    flags: flags.slice(0, 4),
  };
}

export { QUIET_MCAP };
