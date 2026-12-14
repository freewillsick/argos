import { CopyButton } from "@/components/copy-button";
import { CurveChip, OpenOn } from "@/components/open-on";
import { ShareBar } from "@/components/share-bar";
import { TokenImage } from "@/components/token-card";
import { VerdictBadge } from "@/components/verdict-badge";
import type { Verdict } from "@/lib/analysis/verdict";
import { formatAge, formatCount, formatUsd, marketCapLabel, shortAddress } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";

export function TokenHeader({
  snapshot,
  verdict,
}: {
  snapshot: TokenSnapshot;
  verdict: Verdict;
}) {
  const cap = formatUsd(snapshot.token.marketCapUsd);

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border px-3 py-2.5 sm:px-4">
      <div className="flex items-center gap-3">
        <TokenImage src={snapshot.token.image} name={snapshot.token.name} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-base font-medium tracking-[-0.02em]">
              {snapshot.token.name}
            </h1>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {snapshot.token.symbol}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground">
              {marketCapLabel(snapshot.token.marketCapKind)} {cap}
            </span>
            <span aria-hidden="true"> · </span>
            Liq {formatUsd(snapshot.token.liquidityUsd)}
            <span aria-hidden="true"> · </span>
            {formatCount(snapshot.token.holders)} holders
            <span aria-hidden="true"> · </span>
            {formatAge(snapshot.token.createdAt, snapshot.fetchedAt)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <VerdictBadge tone={verdict.tone} />
          {snapshot.pump ? (
            <span className="hidden md:inline-flex">
              <CurveChip pump={snapshot.pump} compact />
            </span>
          ) : null}
          <ShareBar symbol={snapshot.token.symbol} verdict={verdict.line} compact />
        </div>
      </div>
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        <span className="shrink-0 font-mono text-xs text-muted-foreground">
          {shortAddress(snapshot.mint, 4, 4)}
        </span>
        <CopyButton value={snapshot.mint} label="Copy mint address" size="icon-sm" />
        {snapshot.pump ? (
          <span className="md:hidden">
            <CurveChip pump={snapshot.pump} compact />
          </span>
        ) : null}
        <OpenOn
          mint={snapshot.mint}
          poolAddress={snapshot.poolAddress}
          pump={snapshot.pump}
          compact
        />
      </div>
    </div>
  );
}
