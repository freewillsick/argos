import { Button } from "@/components/ui/button";
import type { PumpCurve } from "@/lib/types";

export function CurveChip({
  pump,
  compact = false,
}: {
  pump: PumpCurve;
  compact?: boolean;
}) {
  const size = compact ? "h-7 px-2.5 text-xs" : "h-11 px-3 text-sm";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-medium ${size} ${
        pump.graduated
          ? "bg-[var(--tone-clean-bg)] text-[var(--tone-clean-fg)]"
          : "bg-[var(--tone-bundled-bg)] text-[var(--tone-bundled-fg)]"
      }`}
    >
      {pump.graduated
        ? compact
          ? "Graduated"
          : "Graduated to PumpSwap"
        : compact
          ? `Curve ${Math.round(pump.progressPct)}%`
          : `Bonding curve ${Math.round(pump.progressPct)}%`}
    </span>
  );
}

export function OpenOn({
  mint,
  poolAddress,
  pump,
  compact = false,
}: {
  mint: string;
  poolAddress: string | null;
  pump: PumpCurve | null;
  compact?: boolean;
}) {
  const links = [
    { label: "pump.fun", href: `https://pump.fun/coin/${mint}` },
    { label: "fomo", href: `https://fomo.family/tokens/solana/${mint}` },
    poolAddress
      ? {
          label: "Axiom",
          href: `https://axiom.trade/meme/${poolAddress}?chain=sol`,
        }
      : null,
    { label: "DEX Screener", href: `https://dexscreener.com/solana/${mint}` },
    { label: "Solscan", href: `https://solscan.io/token/${mint}` },
  ].filter((link): link is { label: string; href: string } => link != null);

  return (
    <div className={compact ? "flex items-center gap-1.5" : "flex flex-col gap-2"}>
      {compact ? null : <p className="text-sm text-muted-foreground">Open on</p>}
      <div className={`flex items-center gap-1.5 ${compact ? "" : "flex-wrap gap-2"}`}>
        {links.map((link) => (
          <Button
            key={link.label}
            variant="outline"
            size={compact ? "sm" : "default"}
            className={compact ? "h-8 shrink-0 px-2.5" : "h-11 px-3"}
            asChild
          >
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </Button>
        ))}
        {pump && !compact ? <CurveChip pump={pump} /> : null}
      </div>
    </div>
  );
}
