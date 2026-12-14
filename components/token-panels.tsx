import { ChartReplay } from "@/components/chart-replay";
import { ClusterGraph } from "@/components/cluster-graph";
import { CountUp } from "@/components/count-up";
import { Flags } from "@/components/flags";
import { Holders } from "@/components/holders";
import { RugCheck } from "@/components/rug-check";
import { StoryCard } from "@/components/story-card";
import { bundleExplanation, presentCluster } from "@/lib/analysis/bundle";
import { chartMarkers, volumeRead } from "@/lib/analysis/chart";
import type { Verdict } from "@/lib/analysis/verdict";
import { formatSnapshotDate } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";

export function OverviewPanel({
  snapshot,
  verdict,
}: {
  snapshot: TokenSnapshot;
  verdict: Verdict;
}) {
  return (
    <div className="flex w-full flex-col gap-5">
      <h2 className="max-w-3xl text-[1.45rem] font-medium leading-[1.2] tracking-[-0.03em] sm:text-[1.7rem]">
        {verdict.line}
      </h2>
      <div className="lg:hidden">
        <Flags flags={verdict.flags} />
      </div>
      <RugCheck snapshot={snapshot} embedded />
      <p className="text-sm text-muted-foreground lg:hidden">
        Snapshot {formatSnapshotDate(snapshot.fetchedAt)}. Read-only. Not advice.
      </p>
    </div>
  );
}

export function BundlesPanel({ snapshot }: { snapshot: TokenSnapshot }) {
  const presented = presentCluster(snapshot);
  const cluster = presented.unreliable ? null : presented.cluster;
  const map = presented.cluster;
  const explanation = presented.unreliable
    ? `RugCheck’s holding figure for this ${snapshot.cluster?.walletCount.toLocaleString("en-US")}-wallet network is larger than the supply, so it isn’t counted as a bundle. The map still shows the wallets, sized from the holder list when a wallet matches.`
    : bundleExplanation(
        cluster,
        cluster ? snapshot.networkCount : 0,
        cluster ? snapshot.otherNetworksPct : 0,
      );

  return (
    <div className="flex flex-col gap-4">
      {cluster ? (
        <p className="text-4xl font-medium tracking-[-0.04em] text-[var(--brand)] sm:text-5xl">
          <CountUp value={cluster.totalPct} />
        </p>
      ) : null}
      <p className="max-w-prose text-pretty">{explanation}</p>
      {map && map.nodes.length > 0 ? <ClusterGraph cluster={map} /> : null}
    </div>
  );
}

export function ChartPanel({ snapshot }: { snapshot: TokenSnapshot }) {
  const markers = chartMarkers(snapshot.candles, snapshot.trades);
  const volume = volumeRead(snapshot.candles, snapshot.trades);

  return (
    <div className="flex flex-col gap-4">
      <ChartReplay
        candles={snapshot.candles}
        markers={markers}
        resolution={snapshot.candleResolution}
      />
      <p
        className={`max-w-prose text-sm text-pretty ${
          volume.suspicious ? "text-[var(--warn)]" : "text-muted-foreground"
        }`}
      >
        {volume.note}
      </p>
    </div>
  );
}

export function HoldersPanel({ snapshot }: { snapshot: TokenSnapshot }) {
  return (
    <Holders holders={snapshot.holdersTop} embedded />
  );
}

export function StoryPanel({ snapshot }: { snapshot: TokenSnapshot }) {
  return (
    <div className="w-full max-w-3xl">
      <StoryCard snapshot={snapshot} embedded />
    </div>
  );
}
