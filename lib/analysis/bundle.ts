import { formatPct } from "@/lib/format";
import type { Cluster, ClusterNode, TokenSnapshot } from "@/lib/types";

/**
 * RugCheck's network "holdings" sometimes sum to more than the supply.
 * When that happens, keep the map but replace percents we can check
 * against the top-holder list, and drop the impossible total.
 */
export function presentCluster(snapshot: TokenSnapshot): {
  cluster: Cluster | null;
  unreliable: boolean;
} {
  const raw = snapshot.cluster;
  if (!raw || raw.totalPct < 1) return { cluster: null, unreliable: false };

  const holderPct = new Map<string, number>();
  for (const holder of snapshot.holdersTop) {
    holderPct.set(holder.owner, holder.pct);
    holderPct.set(holder.address, holder.pct);
  }

  const nodes: ClusterNode[] = raw.nodes.map((node) => {
    const known = holderPct.get(node.id);
    if (known != null) return { ...node, pct: known };
    if (node.pct > 100) return { ...node, pct: 0 };
    return node;
  });

  if (raw.totalPct <= 100) {
    return { cluster: { ...raw, nodes }, unreliable: false };
  }

  if (nodes.length === 0) return { cluster: null, unreliable: true };
  return {
    cluster: { ...raw, nodes, totalPct: raw.totalPct },
    unreliable: true,
  };
}

export function bundleExplanation(
  cluster: Cluster | null,
  networkCount: number,
  otherNetworksPct: number,
): string {
  if (!cluster) {
    return "RugCheck didn’t return a linked-wallet cluster for this mint.";
  }

  const others = Math.max(networkCount - 1, 0);
  const extra =
    others > 0
      ? ` ${others} other linked group${others === 1 ? "" : "s"} hold another ${formatPct(otherNetworksPct)}.`
      : "";
  const sample = cluster.truncated
    ? " The map shows the largest wallets in that group."
    : "";

  if (cluster.nodes.length === 0) {
    return `${cluster.walletCount} wallets in the largest network hold ${formatPct(cluster.totalPct)} together. The wallet map wasn’t available to draw.${extra}`;
  }

  const funded = cluster.hubPct < 0.25;
  const how = funded ? "funded by the same wallet" : "tied to the same hub";
  const min = cluster.holdingMinPct;
  const max = cluster.holdingMaxPct;
  if (min != null && max != null && cluster.walletCount > 1 && max <= min * 3 + 0.4) {
    const count = Math.max(cluster.walletCount - (funded ? 1 : 0), 1);
    return `${count} wallets each hold ${formatPct(min)}–${formatPct(max)}, ${how}.${extra}${sample}`;
  }

  return `${cluster.walletCount} linked wallets hold ${formatPct(cluster.totalPct)} together, ${how}.${extra}${sample}`;
}
