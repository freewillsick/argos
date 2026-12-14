import { HomeOrbit, TokenTicker } from "@/components/home-signal";
import { PasteForm } from "@/components/paste-form";
import { TokenCard } from "@/components/token-card";
import { getProvider } from "@/lib/data";
import { formatSnapshotDate, formatUsd, marketCapLabel } from "@/lib/format";

export default function Home() {
  let providerNote: string | null = null;
  let tokens: ReturnType<ReturnType<typeof getProvider>["list"]> = [];
  try {
    tokens = getProvider().list();
  } catch (error) {
    providerNote = error instanceof Error ? error.message : "The data provider failed.";
  }
  const stamped = tokens[0]?.fetchedAt;
  const ticker = tokens.map((snapshot) => ({
    mint: snapshot.mint,
    symbol: snapshot.token.symbol,
    cap: `${marketCapLabel(snapshot.token.marketCapKind) === "FDV" ? "FDV " : ""}${formatUsd(snapshot.token.marketCapUsd)}`,
  }));

  return (
    <div id="content" className="h-full overflow-y-auto">
      <main className="flex flex-col gap-8 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:pt-8">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-8">
          <div className="lg:col-start-2 lg:row-start-1">
            <HomeOrbit />
          </div>
          <div className="flex max-w-[40rem] flex-col gap-5 lg:col-start-1 lg:row-start-1">
            <div className="flex flex-col gap-2">
              <h1 className="text-[2rem] font-medium leading-[1.1] tracking-[-0.03em] sm:text-[2.6rem]">
                Paste a mint.
              </h1>
              <p className="max-w-[36rem] text-base leading-snug text-muted-foreground sm:text-lg">
                Bundles, rugs, a chart you can replay, and who’s holding. Plain
                words, from on-chain data. No wallet, no login.
              </p>
            </div>
            <PasteForm />
          </div>
        </div>
        <TokenTicker tokens={ticker} />
        <section className="flex flex-col gap-4">
          <h2 className="text-xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Demo set
          </h2>
          {providerNote ? (
            <p className="max-w-prose text-sm text-destructive">{providerNote}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {tokens.map((snapshot) => (
                <li key={snapshot.mint}>
                  <TokenCard snapshot={snapshot} />
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-foreground">
            {stamped ? `Snapshots from ${formatSnapshotDate(stamped)}. ` : null}
            Free sources only. Not a trade signal.
          </p>
        </section>
      </main>
    </div>
  );
}
