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
    <div className="flex flex-col gap-4 border-b border-border pt-6 pb-5">
      <div className="flex items-start gap-4">
        <TokenImage src={snapshot.token.image} name={snapshot.token.name} size={48} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-lg font-medium tracking-[-0.02em]">
              {snapshot.token.name}
            </h1>
            <span className="shrink-0 font-mono text-sm text-muted-foreground">
              {snapshot.token.symbol}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground">
              {marketCapLabel(snapshot.token.marketCapKind)} {cap}
            </span>
            <span>Liq {formatUsd(snapshot.token.liquidityUsd)}</span>
            <span>{formatCount(snapshot.token.holders)} holders</span>
            <span>{formatAge(snapshot.token.createdAt, snapshot.fetchedAt)}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <VerdictBadge tone={verdict.tone} />
          {snapshot.pump ? (
            <span className="hidden md:inline-flex">
              <CurveChip pump={snapshot.pump} compact />
            </span>
          ) : null}
          <ShareBar symbol={snapshot.token.symbol} verdict={verdict.line} compact />
        </div>
      </div>
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pt-1">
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
