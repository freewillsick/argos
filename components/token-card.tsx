import Image from "next/image";
import Link from "next/link";

import { VerdictBadge } from "@/components/verdict-badge";
import { verdictFor } from "@/lib/analysis/verdict";
import { formatAge, formatUsd, marketCapLabel } from "@/lib/format";
import type { TokenSnapshot } from "@/lib/types";

export function TokenCard({ snapshot }: { snapshot: TokenSnapshot }) {
  const verdict = verdictFor(snapshot);
  const cap = formatUsd(snapshot.token.marketCapUsd);
  const capLabel = marketCapLabel(snapshot.token.marketCapKind);

  return (
    <article className="surface relative flex flex-col gap-3 p-3.5 transition-[box-shadow] duration-150 ease-[var(--ease-out-expo)] hover:shadow-[var(--elevation-raised-hover)]">
      <div className="flex items-center gap-3">
        <TokenImage src={snapshot.token.image} name={snapshot.token.name} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-mono text-base font-medium tracking-[-0.01em]">
            <Link
              href={`/t/${snapshot.mint}`}
              prefetch={true}
              className="after:absolute after:inset-0 after:content-['']"
            >
              {snapshot.token.symbol}
              <span className="sr-only">, {snapshot.token.name}</span>
            </Link>
          </h2>
          <p className="truncate text-sm text-muted-foreground">{snapshot.token.name}</p>
        </div>
        <VerdictBadge tone={verdict.tone} />
      </div>
      <p className="line-clamp-2 text-sm text-pretty" title={verdict.line}>
        {verdict.line}
      </p>
      <p className="mt-auto font-mono text-sm tabular-nums text-muted-foreground">
        {capLabel} {cap}
        <span aria-hidden="true"> · </span>
        {formatAge(snapshot.token.createdAt, snapshot.fetchedAt)}
      </p>
    </article>
  );
}

export function TokenImage({
  src,
  name,
  size = 48,
}: {
  src: string | null;
  name: string;
  size?: number;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted shadow-[0_0_0_1px_var(--image-ring)]"
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="text-sm font-medium">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}
