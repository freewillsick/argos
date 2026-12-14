import type { TokenSnapshot } from "@/lib/types";

export interface TokenDataProvider {
  readonly id: "fixture" | "helius" | "birdeye";
  list(): TokenSnapshot[];
  get(mint: string): TokenSnapshot | null;
}
