import Link from "next/link";

const OUTER = [18, 70, 122, 174, 226, 278, 330] as const;

function point(degrees: number, radius: number): [number, number] {
  const angle = (degrees * Math.PI) / 180;
  return [120 + Math.cos(angle) * radius, 120 + Math.sin(angle) * radius];
}

export function HomeOrbit() {
  return (
    <div className="home-orbit mx-auto lg:mx-0" aria-hidden="true">
      <svg viewBox="0 0 240 240" className="size-full">
        <circle cx="120" cy="120" r="92" fill="none" stroke="var(--border)" />
        <circle cx="120" cy="120" r="58" fill="none" stroke="var(--border)" />
        <g className="home-orbit-spin">
          {OUTER.map((degrees) => {
            const [x, y] = point(degrees, 92);
            return (
              <line
                key={degrees}
                x1="120"
                y1="120"
                x2={x}
                y2={y}
                stroke="var(--graph-link)"
                strokeWidth="1"
              />
            );
          })}
          {OUTER.map((degrees, index) => {
            const [x, y] = point(degrees, index % 2 === 0 ? 92 : 58);
            return (
              <circle
                key={`n-${degrees}`}
                cx={x}
                cy={y}
                r={index % 3 === 0 ? 7 : 5}
                fill={index % 3 === 0 ? "var(--brand)" : "var(--foreground)"}
              />
            );
          })}
        </g>
        <circle className="home-hub" cx="120" cy="120" r="26" fill="var(--brand)" opacity="0.22" />
        <circle cx="120" cy="120" r="9" fill="var(--brand)" />
      </svg>
    </div>
  );
}

export function TokenTicker({
  tokens,
}: {
  tokens: { mint: string; symbol: string; cap: string }[];
}) {
  if (tokens.length === 0) return null;
  const loop = [...tokens, ...tokens];

  return (
    <div className="ticker">
      <div className="ticker-track flex w-max gap-2">
        {loop.map((token, index) => (
          <Link
            key={`${token.mint}-${index}`}
            href={`/t/${token.mint}`}
            className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3 font-mono text-xs ${
              index >= tokens.length ? "ticker-copy" : ""
            }`}
          >
            <span>{token.symbol}</span>
            <span className="text-muted-foreground tabular-nums">{token.cap}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
