import { Flags } from "@/components/flags";
import { RugFacts } from "@/components/rug-check";
import type { Verdict } from "@/lib/analysis/verdict";
import { formatSnapshotDate } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";

export function TokenSummary({
  snapshot,
  verdict,
}: {
  snapshot: TokenSnapshot;
  verdict: Verdict;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-pretty">{verdict.line}</p>
      <Flags flags={verdict.flags} />
      <div data-aside-facts>
        <RugFacts snapshot={snapshot} />
      </div>
      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        <p>
          Snapshot {formatSnapshotDate(snapshot.fetchedAt)}. RugCheck, GeckoTerminal,
          and Solana RPC. Read-only. Not advice.
        </p>
        {snapshot.gaps.map((gap) => (
          <p key={gap}>{gap}</p>
        ))}
      </div>
    </div>
  );
}
