import { cn } from "cn";

import { Separator } from "@/components/ui/separator";
import { formatPct, formatUsd, shortAddress } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";
import { topWalletPct } from "@/lib/analysis/verdict";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b-[length:var(--hairline)] border-border py-2.5 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="max-w-[62%] text-right text-sm text-pretty tabular-nums">{value}</dd>
    </div>
  );
}

export function rugRows(snapshot: TokenSnapshot): { label: string; value: string }[] {
  const { authorities, liquidity, creator } = snapshot;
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

  return [
    { label: "Mint authority", value: authority(authorities.mintAuthority) },
    { label: "Freeze authority", value: authority(authorities.freezeAuthority) },
    { label: "Liquidity", value: lp },
    { label: "Top 10 wallets", value: top10 == null ? "Unknown" : formatPct(top10) },
    { label: "Creator", value: creatorLine },
    { label: "Past launches", value: quiet },
  ];
}

export function RugFacts({
  snapshot,
  className,
}: {
  snapshot: TokenSnapshot;
  className?: string;
}) {
  return (
    <dl className={cn("surface px-4", className)}>
      {rugRows(snapshot).map((row) => (
        <Fact key={row.label} label={row.label} value={row.value} />
      ))}
    </dl>
  );
}

export function RugCheck({
  snapshot,
  embedded = false,
}: {
  snapshot: TokenSnapshot;
  embedded?: boolean;
}) {
  const { authorities, creator, risks } = snapshot;

  return (
    <section className={embedded ? "flex flex-col gap-4" : "flex flex-col gap-6"}>
      {embedded ? null : (
        <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
          Rug check
        </h2>
      )}
      <RugFacts snapshot={snapshot} />
      <p className="max-w-prose text-sm text-muted-foreground">
        Top 10 skips pools and lockers. “Under $1k” is the market cap RugCheck
        still sees. It does not label a past launch as a rug.
        {authorities.rpcConfirmed
          ? " Authorities were read from Solana."
          : " Authorities are from RugCheck. The public RPC didn’t confirm them."}
      </p>
      {risks.length > 0 ? (
        <ul className="flex max-w-prose flex-col gap-3">
          {risks.slice(0, 4).map((risk, index) => (
            <li key={`${risk.level}-${risk.name}-${index}`} className="text-sm">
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
