import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ClusterGraph } from "@/components/cluster-graph";
import { ChartReplay } from "@/components/chart-replay";
import { CopyButton } from "@/components/copy-button";
import { CountUp } from "@/components/count-up";
import { Flags } from "@/components/flags";
import { Holders } from "@/components/holders";
import { OpenOn } from "@/components/open-on";
import { PasteForm } from "@/components/paste-form";
import { RugCheck } from "@/components/rug-check";
import { ShareBar } from "@/components/share-bar";
import { SiteHeader } from "@/components/site-header";
import { StoryCard } from "@/components/story-card";
import { TokenCard, TokenImage } from "@/components/token-card";
import { VerdictBadge } from "@/components/verdict-badge";
import { bundleExplanation, presentCluster } from "@/lib/analysis/bundle";
import { chartMarkers, volumeRead } from "@/lib/analysis/chart";
import { verdictFor } from "@/lib/analysis/verdict";
import { listFixtureMints } from "@/lib/data/fixture";
import { getProvider } from "@/lib/data";
import {
  formatAge,
  formatSnapshotDate,
  marketCapLabel,
  shortAddress,
} from "@/lib/format";
import { isMintAddress } from "@/lib/mint";

export function generateStaticParams() {
  return listFixtureMints().map((mint) => ({ mint }));
}

export async function generateMetadata(
  props: PageProps<"/t/[mint]">,
): Promise<Metadata> {
  const { mint } = await props.params;
  let snapshot = null;
  if (isMintAddress(mint)) {
    try {
      snapshot = getProvider().get(mint);
    } catch {
      snapshot = null;
    }
  }
  if (!snapshot) {
    return { title: "Not in the demo set" };
  }
  const verdict = verdictFor(snapshot);
  const title = snapshot.token.symbol;
  return {
    title,
    description: verdict.line,
    openGraph: {
      title: `${snapshot.token.symbol} · Argos`,
      description: verdict.line,
      images: [{ url: `/api/og/${mint}`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${snapshot.token.symbol} · Argos`,
      description: verdict.line,
      images: [`/api/og/${mint}`],
    },
  };
}

export default async function TokenPage(props: PageProps<"/t/[mint]">) {
  const { mint } = await props.params;
  const shell = (children: ReactNode) => (
    <div className="mx-auto flex w-full max-w-[840px] flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(4rem,env(safe-area-inset-bottom))]">
      <SiteHeader />
      <main id="content" className="flex flex-col gap-16 pt-6">
        {children}
      </main>
    </div>
  );

  if (!isMintAddress(mint)) {
    return shell(
      <Missing
        title="That isn’t a Solana mint."
        body="Mint addresses are base58, usually 32–44 characters."
      />,
    );
  }

  let snapshot = null;
  let providerNote: string | null = null;
  try {
    snapshot = getProvider().get(mint);
  } catch (error) {
    providerNote = error instanceof Error ? error.message : "The data provider failed.";
  }

  if (providerNote) {
    return shell(<p className="text-sm text-destructive">{providerNote}</p>);
  }

  if (!snapshot) {
    return shell(
      <Missing
        title="Not in the demo set yet."
        body="Argos is running on a fixed set of snapshots. Pick one of these, or paste another mint from the list."
      />,
    );
  }

  const verdict = verdictFor(snapshot);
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
  const markers = chartMarkers(snapshot.candles, snapshot.trades);
  const volume = volumeRead(snapshot.candles, snapshot.trades);
  const cap = snapshot.token.marketCapUsd;

  return shell(
    <>
      <header className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <TokenImage src={snapshot.token.image} name={snapshot.token.name} size={64} />
            <div className="min-w-0">
              <p className="truncate text-lg font-medium tracking-[-0.02em]">
                {snapshot.token.name}
              </p>
              <p className="font-mono text-sm text-muted-foreground">
                {snapshot.token.symbol}
                {snapshot.token.launchpad ? ` · ${snapshot.token.launchpad}` : ""}
                <span aria-hidden="true"> · </span>
                {formatAge(snapshot.token.createdAt, snapshot.fetchedAt)}
              </p>
            </div>
          </div>
          <VerdictBadge tone={verdict.tone} />
        </div>
        <h1 className="max-w-[38rem] text-[1.65rem] font-medium leading-[1.2] tracking-[-0.03em] sm:text-[2rem]">
          {verdict.line}
        </h1>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <p className="flex flex-col">
            <span className="text-sm text-muted-foreground">
              {marketCapLabel(snapshot.token.marketCapKind)}
            </span>
            <span className="text-3xl font-medium tracking-[-0.03em]">
              {cap == null ? "—" : <CountUp value={cap} kind="usd" />}
            </span>
          </p>
        </div>
        <Flags flags={verdict.flags} />
        <div className="flex flex-wrap items-center gap-2">
          <ShareBar symbol={snapshot.token.symbol} verdict={verdict.line} />
          <span className="font-mono text-[13px] text-muted-foreground">
            {shortAddress(snapshot.mint, 6, 6)}
          </span>
          <CopyButton value={snapshot.mint} label="Copy mint address" />
        </div>
        <OpenOn
          mint={snapshot.mint}
          poolAddress={snapshot.poolAddress ?? null}
          pump={snapshot.pump ?? null}
        />
      </header>

      <section className="flex flex-col gap-5">
        <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
          Is it bundled?
        </h2>
        {cluster ? (
          <p className="text-5xl font-medium tracking-[-0.04em] text-[var(--brand)]">
            <CountUp value={cluster.totalPct} />
          </p>
        ) : null}
        <p className="max-w-prose text-pretty">{explanation}</p>
        {map && map.nodes.length > 0 ? <ClusterGraph cluster={map} /> : null}
      </section>

      <RugCheck snapshot={snapshot} />

      <section className="flex flex-col gap-5">
        <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
          Is the chart real?
        </h2>
        <ChartReplay
          candles={snapshot.candles}
          markers={markers}
          resolution={snapshot.candleResolution}
        />
        <p
          className={`max-w-prose text-sm text-pretty ${volume.suspicious ? "text-[var(--warn)]" : "text-muted-foreground"}`}
        >
          {volume.note}
        </p>
      </section>

      <StoryCard snapshot={snapshot} />
      <Holders holders={snapshot.holdersTop} />

      <footer className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p>
          Snapshot {formatSnapshotDate(snapshot.fetchedAt)}. RugCheck,
          GeckoTerminal, and Solana RPC. Read-only. Not advice.
        </p>
        {snapshot.gaps.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {snapshot.gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        ) : null}
      </footer>
    </>,
  );
}

function Missing({ title, body }: { title: string; body: string }) {
  const tokens = (() => {
    try {
      return getProvider().list();
    } catch {
      return [];
    }
  })();

  return (
    <div className="flex flex-col gap-10">
      <div className="flex max-w-prose flex-col gap-3">
        <h1 className="text-[2rem] font-medium leading-[1.15] tracking-[-0.02em]">
          {title}
        </h1>
        <p className="text-muted-foreground">{body}</p>
      </div>
      <PasteForm />
      {tokens.length > 0 ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {tokens.map((snapshot) => (
            <li key={snapshot.mint}>
              <TokenCard snapshot={snapshot} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
