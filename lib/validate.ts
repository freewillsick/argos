import type { TokenSnapshot } from "@/lib/types";

export function isSnapshot(value: unknown): value is TokenSnapshot {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<TokenSnapshot>;
  return (
    v.schemaVersion === 1 &&
    typeof v.mint === "string" &&
    !!v.token &&
    typeof v.token === "object" &&
    Array.isArray(v.holdersTop) &&
    Array.isArray(v.candles) &&
    Array.isArray(v.trades) &&
    Array.isArray(v.risks) &&
    Array.isArray(v.gaps)
  );
}
