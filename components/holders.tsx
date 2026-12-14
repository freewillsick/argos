import { formatPct, shortAddress } from "@/lib/format";
import type { Holder } from "@/lib/types";

export function Holders({
  holders,
  embedded = false,
}: {
  holders: Holder[];
  embedded?: boolean;
}) {
  const max = holders.reduce((peak, holder) => Math.max(peak, holder.pct), 0) || 1;

  return (
    <section className={embedded ? "flex flex-col gap-3" : "flex flex-col gap-5"}>
      <div className="flex flex-col gap-2">
        {embedded ? null : (
          <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
            Who’s in it?
          </h2>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">
          Largest accounts from RugCheck. Pools and lockers are labeled when
          the name is known. Top traders come later.
        </p>
      </div>
      {holders.length === 0 ? (
        <p className="text-sm text-muted-foreground">No holder list in this snapshot.</p>
      ) : (
        <ol className="surface flex flex-col px-4">
          {holders.map((holder, index) => (
            <li
              key={holder.address}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b-[length:var(--hairline)] border-border py-3 last:border-b-0"
            >
              <span className="tabular-nums text-sm text-muted-foreground">{index + 1}</span>
              <div className="min-w-0">
                <p
                  className={`truncate text-sm ${holder.label ? "" : "font-mono"}`}
                  title={holder.owner}
                >
                  {holder.label ?? shortAddress(holder.owner)}
                  {holder.insider ? (
                    <span className="ml-2 text-muted-foreground">Insider</span>
                  ) : null}
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full origin-left bg-foreground/80"
                    style={{ width: `${Math.max(2, (holder.pct / max) * 100)}%` }}
                  />
                </div>
              </div>
              <span className="font-mono text-sm tabular-nums">{formatPct(holder.pct)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
