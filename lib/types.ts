/** Snapshot of one token, written by `scripts/seed.ts` and read by the app. */

export type TokenLink = {
  label: string;
  href: string;
};

/** On-chain pump.fun bonding curve. Null when the mint was not launched there. */
export type PumpCurve = {
  graduated: boolean;
  /** 0–100. 100 when the curve is complete. */
  progressPct: number;
  /** Set when the account records a creator. Older curves leave this empty. */
  creator: string | null;
};

export type HolderKind = "AMM" | "LOCKER" | "CREATOR" | "WALLET" | string;

export type Holder = {
  address: string;
  owner: string;
  pct: number;
  uiAmount: number;
  insider: boolean;
  label: string | null;
  kind: HolderKind | null;
};

export type ClusterNode = {
  id: string;
  pct: number;
  role: "hub" | "wallet";
  label: string | null;
};

export type ClusterLink = {
  source: string;
  target: string;
};

/** One linked-wallet network. Nodes may be a sample of `walletCount`. */
export type Cluster = {
  id: string;
  type: string;
  walletCount: number;
  totalPct: number;
  hubId: string | null;
  hubPct: number;
  /** Smallest and largest non-hub holding, in percent of supply. */
  holdingMinPct: number | null;
  holdingMaxPct: number | null;
  truncated: boolean;
  nodes: ClusterNode[];
  links: ClusterLink[];
};

export type PastLaunch = {
  mint: string;
  createdAt: string | null;
  marketCapUsd: number | null;
};

export type Candle = {
  /** Unix seconds. */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type Trade = {
  t: number;
  side: "buy" | "sell";
  usd: number;
  price: number;
  wallet: string | null;
  anomalous: boolean;
};

export type Market = {
  type: string;
  baseUsd: number | null;
  quoteUsd: number | null;
  lpLockedPct: number | null;
};

export type Risk = {
  name: string;
  description: string;
  level: string;
  value: string | null;
};

export type TokenSnapshot = {
  schemaVersion: 1;
  mint: string;
  fetchedAt: string;
  token: {
    name: string;
    symbol: string;
    image: string | null;
    description: string | null;
    decimals: number;
    supplyUi: number | null;
    priceUsd: number | null;
    marketCapUsd: number | null;
    /** What `marketCapUsd` actually is. */
    marketCapKind: "mcap" | "fdv" | "spot" | null;
    liquidityUsd: number | null;
    holders: number | null;
    createdAt: string | null;
    links: TokenLink[];
    launchpad: string | null;
  };
  /** Main pool, used for the Axiom link. Null when GeckoTerminal had no pool. */
  poolAddress: string | null;
  /** Null for mints that are not pump.fun launches. */
  pump: PumpCurve | null;
  authorities: {
    mintAuthority: string | null;
    freezeAuthority: string | null;
    metadataMutable: boolean | null;
    /** True when a Solana RPC read confirmed the authorities. */
    rpcConfirmed: boolean;
  };
  liquidity: {
    lpLockedPct: number | null;
    /** True only when the data says the LP tokens are burned, not merely locked. */
    burned: boolean | null;
    totalLpProviders: number | null;
    markets: Market[];
  };
  creator: {
    address: string | null;
    balanceUi: number | null;
    balancePct: number | null;
    /** True when a recorded trade is a sell from the creator wallet. */
    sold: boolean | null;
    pastLaunchCount: number;
    /** Other launches whose market cap is under $1k. Not a rug label. */
    quietLaunchCount: number;
    pastLaunches: PastLaunch[];
  };
  risks: Risk[];
  scoreNormalised: number | null;
  holdersTop: Holder[];
  /** Largest linked network, if RugCheck reported one. */
  cluster: Cluster | null;
  networkCount: number;
  /** Combined percent of supply in the networks that are not `cluster`. */
  otherNetworksPct: number;
  candles: Candle[];
  candleResolution: string | null;
  trades: Trade[];
  /** Things a keyless source did not return. */
  gaps: string[];
};
