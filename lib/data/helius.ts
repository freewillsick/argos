import type { TokenSnapshot } from "@/lib/types";

import type { TokenDataProvider } from "./provider";

/**
 * Stub. A Helius key would add parsed transaction history, the real
 * `getTokenLargestAccounts` set, and webhook-grade holder labels.
 * Not called unless DATA_PROVIDER=helius.
 */
export class HeliusProvider implements TokenDataProvider {
  readonly id = "helius" as const;

  list(): TokenSnapshot[] {
    throw new Error(
      "The Helius provider is not wired yet. Unset DATA_PROVIDER to use fixtures.",
    );
  }

  get(mint: string): TokenSnapshot | null {
    throw new Error(
      `The Helius provider is not wired yet (${mint}). Unset DATA_PROVIDER to use fixtures.`,
    );
  }
}
