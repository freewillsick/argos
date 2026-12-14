import type { TokenSnapshot } from "@/lib/types";

import type { TokenDataProvider } from "./provider";

/**
 * Stub. Birdeye would add full trade history, OHLCV past the public
 * GeckoTerminal window, and top traders. Not called unless
 * DATA_PROVIDER=birdeye.
 */
export class BirdeyeProvider implements TokenDataProvider {
  readonly id = "birdeye" as const;

  list(): TokenSnapshot[] {
    throw new Error(
      "The Birdeye provider is not wired yet. Unset DATA_PROVIDER to use fixtures.",
    );
  }

  get(mint: string): TokenSnapshot | null {
    throw new Error(
      `The Birdeye provider is not wired yet (${mint}). Unset DATA_PROVIDER to use fixtures.`,
    );
  }
}
