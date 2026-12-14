import { Button } from "@/components/ui/button";
import type { PumpCurve } from "@/lib/types";

export function OpenOn({
  mint,
  poolAddress,
  pump,
}: {
  mint: string;
  poolAddress: string | null;
  pump: PumpCurve | null;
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
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">Open on</p>
      <div className="flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <Button key={link.label} variant="outline" className="h-11 px-3" asChild>
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
          </Button>
        ))}
        {pump ? (
          <span
            className={`inline-flex h-11 items-center rounded-full px-3 text-sm font-medium ${
              pump.graduated
                ? "bg-[var(--tone-clean-bg)] text-[var(--tone-clean-fg)]"
                : "bg-[var(--tone-bundled-bg)] text-[var(--tone-bundled-fg)]"
            }`}
          >
            {pump.graduated
              ? "Graduated to PumpSwap"
              : `Bonding curve ${Math.round(pump.progressPct)}%`}
          </span>
        ) : null}
      </div>
    </div>
  );
}
