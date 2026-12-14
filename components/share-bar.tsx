"use client";

import { Button } from "@/components/ui/button";

export function ShareBar({
  symbol,
  verdict,
}: {
  symbol: string;
  verdict: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        const url = window.location.href;
        const text = `${symbol} on Argos. ${verdict}`;
        const intent = new URL("https://x.com/intent/tweet");
        intent.searchParams.set("text", text);
        intent.searchParams.set("url", url);
        window.open(intent.toString(), "_blank", "noopener,noreferrer");
      }}
    >
      Share on X
    </Button>
  );
}
