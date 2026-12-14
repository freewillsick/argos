import { Separator } from "@/components/ui/separator";
import { formatPct, formatUsd, shortAddress } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";
import { topWalletPct } from "@/lib/analysis/verdict";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm tabular-nums">{value}</dd>
    </div>
  );
}

export function RugCheck({ snapshot }: { snapshot: TokenSnapshot }) {
  const { authorities, liquidity, creator, risks } = snapshot;
  const top10 = topWalletPct(snapshot.holdersTop);
  const authority = (value: string | null) =>
    value ? `Active · ${shortAddress(value)}` : "Revoked";

  const lp =
    liquidity.burned && liquidity.lpLockedPct != null
      ? `${formatPct(liquidity.lpLockedPct)} burned`
      : liquidity.lpLockedPct != null
        ? `${formatPct(liquidity.lpLockedPct)} locked`
        : "Not in the snapshot";

  const creatorLine = (() => {
    if (creator.sold) return "Sold into the pool";
    if (creator.balancePct == null) return "Unknown";
    if (creator.balancePct < 0.05) return "Holds none right now";
    return formatPct(creator.balancePct);
  })();

  const quiet =
    creator.pastLaunchCount === 0
      ? "No other launches on record"
      : creator.quietLaunchCount > 0
        ? `${creator.pastLaunchCount} other launch${creator.pastLaunchCount === 1 ? "" : "es"}, ${creator.quietLaunchCount} under $1k`
        : `${creator.pastLaunchCount} other launch${creator.pastLaunchCount === 1 ? "" : "es"}`;

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
        Rug check
      </h2>
      <dl className="divide-y divide-[var(--border)] [&>div]:border-0">
        <Fact label="Mint authority" value={authority(authorities.mintAuthority)} />
        <Fact label="Freeze authority" value={authority(authorities.freezeAuthority)} />
        <Fact label="Liquidity" value={lp} />
        <Fact
          label="Top 10 wallets"
          value={top10 == null ? "Unknown" : formatPct(top10)}
        />
        <Fact label="Creator" value={creatorLine} />
        <Fact label="Past launches" value={quiet} />
      </dl>
      <p className="max-w-prose text-sm text-muted-foreground">
        Top 10 skips pools and lockers. “Under $1k” is the market cap RugCheck
        still sees. It does not label a past launch as a rug.
        {authorities.rpcConfirmed
          ? " Authorities were read from Solana."
          : " Authorities are from RugCheck. The public RPC didn’t confirm them."}
      </p>
      {risks.length > 0 ? (
        <ul className="flex max-w-prose flex-col gap-3">
          {risks.slice(0, 4).map((risk) => (
            <li key={risk.name} className="text-sm">
              <span className="font-medium">{risk.name}</span>
              {risk.value ? (
                <span className="tabular-nums text-muted-foreground"> · {risk.value}</span>
              ) : null}
              <span className="text-muted-foreground"> {risk.description}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {creator.pastLaunches.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Creator’s other mints</h3>
          <ul className="flex flex-col">
            {creator.pastLaunches.slice(0, 8).map((launch, index) => (
              <li key={launch.mint}>
                {index > 0 ? <Separator /> : null}
                <div className="flex h-11 items-center justify-between gap-4 text-sm">
                  <span className="font-mono text-[13px]">{shortAddress(launch.mint, 4, 4)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatUsd(launch.marketCapUsd)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {creator.pastLaunchCount > 8 ? (
            <p className="text-sm text-muted-foreground">
              And {creator.pastLaunchCount - 8} more.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
