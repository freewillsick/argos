import { PasteForm } from "@/components/paste-form";
import { TokenCard } from "@/components/token-card";
import { Wordmark } from "@/components/wordmark";
import { getProvider } from "@/lib/data";
import { formatSnapshotDate } from "@/lib/format";

export default function Home() {
  let providerNote: string | null = null;
  let tokens: ReturnType<ReturnType<typeof getProvider>["list"]> = [];
  try {
    tokens = getProvider().list();
  } catch (error) {
    providerNote = error instanceof Error ? error.message : "The data provider failed.";
  }
  const stamped = tokens[0]?.fetchedAt;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(4rem,env(safe-area-inset-bottom))]">
      <header className="flex h-14 items-center">
        <Wordmark />
      </header>
      <main id="content" className="flex flex-col gap-14 pt-8">
        <div className="rise flex max-w-[40rem] flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-[2.5rem] font-medium leading-[1.1] tracking-[-0.03em] sm:text-5xl">
              Paste a mint.
            </h1>
            <p className="max-w-[42rem] text-lg leading-snug text-muted-foreground">
              Bundles, rugs, a chart you can replay, and who’s holding. Plain
              words, from on-chain data. No wallet, no login.
            </p>
          </div>
          <PasteForm />
        </div>
        <section className="flex flex-col gap-5">
          <h2 className="text-sm font-medium text-muted-foreground">Demo set</h2>
          {providerNote ? (
            <p className="max-w-prose text-sm text-destructive">{providerNote}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tokens.map((snapshot) => (
                <li key={snapshot.mint}>
                  <TokenCard snapshot={snapshot} />
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm text-muted-foreground">
            {stamped
              ? `Snapshots from ${formatSnapshotDate(stamped)}. `
              : null}
            Free sources only. Not a trade signal.
          </p>
        </section>
      </main>
    </div>
  );
}
