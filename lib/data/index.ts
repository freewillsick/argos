import { BirdeyeProvider } from "./birdeye";
import { FixtureProvider } from "./fixture";
import { HeliusProvider } from "./helius";
import type { TokenDataProvider } from "./provider";

export type { TokenDataProvider } from "./provider";
export { FixtureProvider } from "./fixture";
export { HeliusProvider } from "./helius";
export { BirdeyeProvider } from "./birdeye";

/** No env vars → fixtures. Live providers stay stubs until they’re built. */
export function getProvider(): TokenDataProvider {
  const choice = process.env.DATA_PROVIDER;
  if (choice === "helius") return new HeliusProvider();
  if (choice === "birdeye") return new BirdeyeProvider();
  return new FixtureProvider();
}
