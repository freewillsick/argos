"use client";

import { Button } from "@/components/ui/button";

export function ShareBar({
  symbol,
  verdict,
  compact = false,
}: {
  symbol: string;
  verdict: string;
  compact?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="default"
      size={compact ? "sm" : "default"}
      className={compact ? "h-8 px-3" : undefined}
      title="Share on X"
      onClick={() => {
        const url = window.location.href;
        const text = `${symbol} on Argos. ${verdict}`;
        const intent = new URL("https://x.com/intent/tweet");
        intent.searchParams.set("text", text);
        intent.searchParams.set("url", url);
        window.open(intent.toString(), "_blank", "noopener,noreferrer");
      }}
    >
      {compact ? "Share" : "Share on X"}
    </Button>
  );
}
