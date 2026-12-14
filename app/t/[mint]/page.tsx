import type { Metadata } from "next";

import { PasteForm } from "@/components/paste-form";
import { TokenCard } from "@/components/token-card";
import { TokenFrame } from "@/components/token-frame";
import { TokenHeader } from "@/components/token-header";
import { VerdictHero } from "@/components/verdict-hero";
import {
  BundlesPanel,
  ChartPanel,
  HoldersPanel,
  OverviewPanel,
  StoryPanel,
} from "@/components/token-panels";
import { TokenSummary } from "@/components/token-summary";
import { verdictFor } from "@/lib/analysis/verdict";
import { listFixtureMints } from "@/lib/data/fixture";
import { getProvider } from "@/lib/data";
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

  if (!isMintAddress(mint)) {
    return (
      <Missing
        title="That isn’t a Solana mint."
        body="Mint addresses are base58, usually 32–44 characters."
      />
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
    return (
      <div id="content" className="py-8">
        <p className="text-sm text-destructive">{providerNote}</p>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <Missing
        title="Not in the demo set yet."
        body="Argos is running on a fixed set of snapshots. Pick one of these, or paste another mint from the list."
      />
    );
  }

  const verdict = verdictFor(snapshot);

  return (
    <TokenFrame
      key={snapshot.mint}
      mint={snapshot.mint}
      header={
        <>
          <TokenHeader snapshot={snapshot} verdict={verdict} />
          <VerdictHero verdict={verdict} />
        </>
      }
      aside={<TokenSummary snapshot={snapshot} verdict={verdict} />}
      panels={{
        overview: <OverviewPanel snapshot={snapshot} verdict={verdict} />,
        bundles: <BundlesPanel snapshot={snapshot} />,
        chart: <ChartPanel snapshot={snapshot} />,
        holders: <HoldersPanel snapshot={snapshot} />,
        story: <StoryPanel snapshot={snapshot} />,
      }}
    />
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
    <div id="content">
      <div className="flex w-full flex-col gap-8 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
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
    </div>
  );
}
