/**
 * Pull keyless public data for the demo mints and write one fixture each.
 * Gentle on purpose: one in-flight request, a pause between calls, backoff on 429.
 *
 *   npm run seed
 *
 * Sources: RugCheck public API, GeckoTerminal public API, Solana public RPC,
 * and the token's own metadata JSON. No API keys.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { ed25519 } from "@noble/curves/ed25519.js";

import type {
  Candle,
  Cluster,
  ClusterLink,
  ClusterNode,
  Holder,
  Market,
  PastLaunch,
  Risk,
  TokenLink,
  PumpCurve,
  TokenSnapshot,
  Trade,
} from "../lib/types";
import { isSnapshot } from "../lib/validate";

const ROOT = process.cwd();
const FIXTURES = path.join(ROOT, "data", "fixtures");
const IMAGES = path.join(ROOT, "public", "tokens");

const PUMP_PROGRAM = "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P";
/** Real tokens sitting in a fresh pump.fun curve, in base units (6 decimals). */
const PUMP_INITIAL_REAL_TOKENS = BigInt("793100000000000");
const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function b58decode(value: string): Buffer {
  let n = BigInt(0);
  for (const char of value) {
    const index = BASE58.indexOf(char);
    if (index < 0) throw new Error("Invalid base58");
    n = n * BigInt(58) + BigInt(index);
  }
  const bytes: number[] = [];
  while (n > BigInt(0)) {
    bytes.push(Number(n & BigInt(255)));
    n >>= BigInt(8);
  }
  bytes.reverse();
  let zeros = 0;
  for (const char of value) {
    if (char === "1") zeros += 1;
    else break;
  }
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(bytes)]);
}

function b58encode(buf: Buffer): string {
  let n = BigInt(0);
  for (const byte of buf) n = (n << BigInt(8)) + BigInt(byte);
  let out = "";
  while (n > BigInt(0)) {
    out = BASE58[Number(n % BigInt(58))] + out;
    n /= BigInt(58);
  }
  for (const byte of buf) {
    if (byte === 0) out = `1${out}`;
    else break;
  }
  return out || "1";
}

function isOnCurve(bytes: Buffer): boolean {
  try {
    ed25519.Point.fromHex(bytes.toString("hex"));
    return true;
  } catch {
    return false;
  }
}

/** PDA ["bonding-curve", mint] under the pump.fun program. */
function bondingCurveAddress(mint: string): string {
  const program = b58decode(PUMP_PROGRAM);
  const seeds = [Buffer.from("bonding-curve"), b58decode(mint)];
  for (let bump = 255; bump >= 0; bump -= 1) {
    const hash = createHash("sha256");
    for (const seed of seeds) hash.update(seed);
    hash.update(Buffer.from([bump]));
    hash.update(program);
    hash.update("ProgramDerivedAddress");
    const out = hash.digest();
    if (!isOnCurve(out)) return b58encode(out);
  }
  throw new Error("No bonding-curve PDA");
}

/**
 * Anchor account `BondingCurve`, checked against live accounts:
 * discriminator, then five u64s, a complete flag, then a creator pubkey.
 * Later program upgrades append fields; we only read this prefix.
 * A curve that is not `complete` reports progress from tokens sold out of
 * the initial 793.1M real-token reserve.
 */
function decodePumpCurve(data: Buffer, owner: string): PumpCurve | null {
  const discriminator = createHash("sha256").update("account:BondingCurve").digest().subarray(0, 8);
  if (owner !== PUMP_PROGRAM || data.length < 49 || !data.subarray(0, 8).equals(discriminator)) {
    return null;
  }
  const realToken = data.readBigUInt64LE(24);
  const graduated = data[48] === 1;
  let progressPct = 100;
  if (!graduated) {
    progressPct =
      realToken >= PUMP_INITIAL_REAL_TOKENS
        ? 0
        : Number(((PUMP_INITIAL_REAL_TOKENS - realToken) * BigInt(10000)) / PUMP_INITIAL_REAL_TOKENS) /
          100;
  }
  let creator: string | null = null;
  if (data.length >= 81) {
    const encoded = b58encode(data.subarray(49, 81));
    if (encoded !== "11111111111111111111111111111111") creator = encoded;
  }
  return { graduated, progressPct, creator };
}

async function fetchPumpCurve(mint: string): Promise<PumpCurve | null> {
  const response = await request("https://api.mainnet-beta.solana.com", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getAccountInfo",
      params: [bondingCurveAddress(mint), { encoding: "base64" }],
    }),
  });
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (!isRecord(payload) || !isRecord(payload.result)) return null;
  const value = payload.result.value;
  if (!isRecord(value) || !Array.isArray(value.data) || typeof value.data[0] !== "string") {
    return null;
  }
  const owner = str(value.owner) ?? "";
  return decodePumpCurve(Buffer.from(value.data[0], "base64"), owner);
}

function pickPoolAddress(payload: unknown): string | null {
  const pools =
    isRecord(payload) && Array.isArray(payload.data) ? payload.data.filter(isRecord) : [];
  const ranked = pools
    .map((pool) => {
      const attributes = isRecord(pool.attributes) ? pool.attributes : {};
      const volume = isRecord(attributes.volume_usd) ? (num(attributes.volume_usd.h24) ?? 0) : 0;
      return { attributes, reserve: num(attributes.reserve_in_usd) ?? 0, volume };
    })
    .sort((a, b) => {
      if ((a.volume > 0) !== (b.volume > 0)) return b.volume > 0 ? 1 : -1;
      return b.reserve - a.reserve;
    });
  return str(ranked[0]?.attributes.address);
}

/** Curated mix: bundled, rugged, runners, one established coin, one launch from today. */
const MINTS = [
  "6rSz9pv4bBiNKu8vp6o53SLH6mcLkNhoTHUgVHrZpump", // BRUME, bundled
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", // BONK
  "Bo9jh3wsmcC2AjakLWzNmKJ3SgtZmXEcSaW7L2FAvUsU", // LIBRA
  "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", // FARTCOIN
  "9vv3fTog9tHyUV14QyxoRf1zT8WaerH7pLfCbYj6pump", // WEIGHTS, launched 14 Dec 2026
  "2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump", // PNUT
  "FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P", // MELANIA
  "CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump", // GOAT
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", // POPCAT
  "ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY", // MOODENG
];

const HEADERS = {
  "User-Agent": "ArgosSeed/1.0 (public demo fixtures)",
  Accept: "application/json;version=20230203",
};

const BURN = new Set([
  "11111111111111111111111111111111",
  "1nc1nerator11111111111111111111111111111111",
]);

let nextSlot = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function pace(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + 1_300;
  if (wait > 0) await sleep(wait);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  let last = "no response";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await pace();
    const response = await fetch(url, {
      ...init,
      headers: { ...HEADERS, ...(init?.headers ?? {}) },
      signal: AbortSignal.timeout(45_000),
    });
    if (response.status === 429 || response.status >= 500) {
      last = `${response.status} ${url}`;
      await sleep(1_800 * 2 ** attempt);
      continue;
    }
    return response;
  }
  throw new Error(last);
}

async function getJson(url: string): Promise<unknown> {
  const response = await request(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json() as Promise<unknown>;
}

async function getBuffer(url: string, maxBytes: number): Promise<Buffer | null> {
  const response = await request(url, { headers: { Accept: "*/*" } });
  if (!response.ok) return null;
  const length = num(response.headers.get("content-length"));
  if (length != null && length > maxBytes) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > maxBytes) return null;
  return bytes;
}

function imageExt(bytes: Buffer): string | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50) return "png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  if (bytes.length > 6 && bytes.subarray(0, 3).toString() === "GIF") return "gif";
  if (bytes.length > 12 && bytes.subarray(0, 4).toString() === "RIFF") return "webp";
  return null;
}

type KnownAccount = { name: string | null; type: string | null };

function knownMap(raw: unknown): Map<string, KnownAccount> {
  const map = new Map<string, KnownAccount>();
  if (!isRecord(raw)) return map;
  for (const [address, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    map.set(address, { name: str(value.name), type: str(value.type) });
  }
  return map;
}

function pinataUrl(url: string | null): string | null {
  if (!url) return null;
  const cid = url.match(/ipfs\/(?:ipfs\/)?([A-Za-z0-9]+)/)?.[1] ?? url.match(/^ipfs:\/\/(.+)$/)?.[1];
  if (!cid) return url;
  return `https://gateway.pinata.cloud/ipfs/${cid}`;
}

function metadataGateways(uri: string | null): string[] {
  if (!uri) return [];
  const urls: string[] = [];
  const cid = uri.match(/ipfs\/(?:ipfs\/)?([A-Za-z0-9]+)/)?.[1] ?? uri.match(/^ipfs:\/\/(.+)$/)?.[1];
  if (cid) {
    urls.push(
      `https://gateway.pinata.cloud/ipfs/${cid}`,
      `https://dweb.link/ipfs/${cid}`,
      `https://ipfs.io/ipfs/${cid}`,
    );
  } else if (/^https?:\/\//i.test(uri)) {
    urls.push(uri);
  }
  return [...new Set(urls)];
}

function collectLinks(meta: Record<string, unknown>): TokenLink[] {
  const pairs: [string, string][] = [
    ["website", "Website"],
    ["external_url", "Website"],
    ["twitter", "X"],
    ["telegram", "Telegram"],
    ["discord", "Discord"],
  ];
  const links: TokenLink[] = [];
  const seen = new Set<string>();
  const consider = (obj: Record<string, unknown>) => {
    for (const [key, label] of pairs) {
      const href = str(obj[key]);
      if (!href || !/^https?:\/\//i.test(href) || seen.has(href)) continue;
      seen.add(href);
      links.push({ label, href });
    }
  };
  consider(meta);
  if (isRecord(meta.extensions)) consider(meta.extensions);
  return links;
}

type GraphNet = {
  id: string;
  type: string;
  nodes: { id: string; holdings: number }[];
  links: ClusterLink[];
};

function parseGraphs(raw: unknown): GraphNet[] {
  if (!Array.isArray(raw)) return [];
  const graphs: GraphNet[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const nodes = Array.isArray(item.nodes)
      ? item.nodes.flatMap((node) => {
          if (!isRecord(node)) return [];
          const id = str(node.id);
          if (!id) return [];
          return [{ id, holdings: num(node.holdings) ?? 0 }];
        })
      : [];
    const links = Array.isArray(item.links)
      ? item.links.flatMap((link) => {
          if (!isRecord(link)) return [];
          const source = str(link.source);
          const target = str(link.target);
          if (!source || !target) return [];
          return [{ source, target }];
        })
      : [];
    graphs.push({
      id: str(item.net_id) ?? str(item.id) ?? `net-${graphs.length}`,
      type: str(item.network_type) ?? str(item.type) ?? "unknown",
      nodes,
      links,
    });
  }
  return graphs;
}

function graphPct(graph: GraphNet, supplyRaw: number): number {
  if (supplyRaw <= 0) return 0;
  const sum = graph.nodes.reduce((total, node) => total + node.holdings, 0);
  return (sum / supplyRaw) * 100;
}

function buildCluster(
  graph: GraphNet,
  supplyRaw: number,
  creator: string | null,
  known: Map<string, KnownAccount>,
): Cluster {
  const totalPct = graphPct(graph, supplyRaw);
  const degree = new Map<string, number>();
  for (const link of graph.links) {
    degree.set(link.source, (degree.get(link.source) ?? 0) + 1);
    degree.set(link.target, (degree.get(link.target) ?? 0) + 1);
  }
  const ranked = [...graph.nodes].sort((a, b) => {
    const degreeDelta = (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0);
    if (degreeDelta !== 0) return degreeDelta;
    return a.holdings - b.holdings;
  });
  const hub = ranked[0];
  const hubId = hub?.id ?? null;
  const pctOf = (holdings: number) =>
    supplyRaw > 0 ? (holdings / supplyRaw) * 100 : 0;
  const hubPct = hub ? pctOf(hub.holdings) : 0;

  const nonHub = graph.nodes
    .filter((node) => node.id !== hubId)
    .map((node) => pctOf(node.holdings))
    .filter((pct) => pct >= 0.01);
  const holdingMinPct = nonHub.length ? Math.min(...nonHub) : null;
  const holdingMaxPct = nonHub.length ? Math.max(...nonHub) : null;

  const limit = 24;
  const truncated = graph.nodes.length > limit;
  const kept = new Set<string>();
  if (hubId) kept.add(hubId);
  const bySize = [...graph.nodes].sort((a, b) => b.holdings - a.holdings);
  for (const node of bySize) {
    if (kept.size >= limit) break;
    kept.add(node.id);
  }

  const labelFor = (id: string, pct: number): string | null => {
    if (creator && id === creator) return "Creator";
    const account = known.get(id);
    if (account?.name) return account.name;
    if (id === hubId && pct < 0.25) return "Funder";
    return null;
  };

  const nodes: ClusterNode[] = graph.nodes
    .filter((node) => kept.has(node.id))
    .map((node) => {
      const pct = pctOf(node.holdings);
      return {
        id: node.id,
        pct,
        role: node.id === hubId ? "hub" : "wallet",
        label: labelFor(node.id, pct),
      };
    });

  const links = graph.links.filter(
    (link) => kept.has(link.source) && kept.has(link.target),
  );

  return {
    id: graph.id,
    type: graph.type,
    walletCount: graph.nodes.length,
    totalPct,
    hubId,
    hubPct,
    holdingMinPct,
    holdingMaxPct,
    truncated,
    nodes,
    links,
  };
}

type ReportNet = { size: number; pct: number; type: string };

function reportNetworks(raw: unknown, supplyRaw: number): ReportNet[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!isRecord(item)) return [];
    const holding = num(item.currentHolding) ?? num(item.tokenAmount) ?? 0;
    return [
      {
        size: num(item.size) ?? num(item.activeAccounts) ?? 0,
        pct: supplyRaw > 0 ? (holding / supplyRaw) * 100 : 0,
        type: str(item.type) ?? "unknown",
      },
    ];
  });
}

async function fetchCandles(
  pool: string,
  createdAt: string | null,
): Promise<{ candles: Candle[]; resolution: string }> {
  const createdMs = createdAt ? new Date(createdAt).getTime() : Date.now();
  const hours = (Date.now() - createdMs) / 3_600_000;
  const plan =
    hours < 48
      ? { frame: "minute", aggregate: 5, resolution: "5m" }
      : hours < 24 * 21
        ? { frame: "hour", aggregate: 1, resolution: "1h" }
        : { frame: "day", aggregate: 1, resolution: "1d" };

  const candles: Candle[] = [];
  const seen = new Set<number>();
  let before: number | undefined;
  const createdSec = createdAt ? Math.floor(createdMs / 1000) : 0;

  // One page. A second page often 401s on this public API, and 1,000 candles
  // already cover the recent life of the pool.
  for (let page = 0; page < 1; page += 1) {
    const params = new URLSearchParams({
      aggregate: String(plan.aggregate),
      limit: "1000",
      currency: "usd",
    });
    if (before) params.set("before_timestamp", String(before));
    const url = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/${plan.frame}?${params}`;
    let payload: unknown;
    try {
      payload = await getJson(url);
    } catch {
      break;
    }
    const list =
      isRecord(payload) &&
      isRecord(payload.data) &&
      isRecord(payload.data.attributes) &&
      Array.isArray(payload.data.attributes.ohlcv_list)
        ? payload.data.attributes.ohlcv_list
        : [];
    if (list.length === 0) break;
    let oldest = Number.POSITIVE_INFINITY;
    for (const row of list) {
      if (!Array.isArray(row) || row.length < 6) continue;
      const t = num(row[0]);
      const o = num(row[1]);
      const h = num(row[2]);
      const l = num(row[3]);
      const c = num(row[4]);
      const v = num(row[5]);
      if (t == null || o == null || h == null || l == null || c == null || v == null) {
        continue;
      }
      oldest = Math.min(oldest, t);
      if (seen.has(t)) continue;
      seen.add(t);
      candles.push({ t, o, h, l, c, v });
    }
    if (!Number.isFinite(oldest) || oldest === before) break;
    before = oldest;
    if (createdSec && oldest <= createdSec) break;
    if (candles.length >= 1_400) break;
  }

  candles.sort((a, b) => a.t - b.t);
  return { candles: candles.slice(-1_400), resolution: plan.resolution };
}

function parseTrades(raw: unknown, mint: string): Trade[] {
  if (!isRecord(raw) || !Array.isArray(raw.data)) return [];
  const trades: Trade[] = [];
  for (const item of raw.data) {
    if (!isRecord(item) || !isRecord(item.attributes)) continue;
    const a = item.attributes;
    const side = str(a.kind);
    if (side !== "buy" && side !== "sell") continue;
    const when = str(a.block_timestamp);
    const t = when ? Math.floor(new Date(when).getTime() / 1000) : null;
    const usd = num(a.volume_in_usd);
    if (t == null || usd == null) continue;
    const fromMint = str(a.from_token_address);
    const price =
      fromMint === mint ? num(a.price_from_in_usd) : num(a.price_to_in_usd);
    trades.push({
      t,
      side,
      usd,
      price: price ?? 0,
      wallet: str(a.tx_from_address),
      anomalous: a.is_anomalous === true,
    });
  }
  trades.sort((a, b) => a.t - b.t);
  return trades.slice(-300);
}

async function fetchRpc(mint: string): Promise<{
  mintAuthority: string | null;
  freezeAuthority: string | null;
  decimals: number | null;
  supplyRaw: number | null;
} | null> {
  const response = await request("https://api.mainnet-beta.solana.com", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getAccountInfo",
      params: [mint, { encoding: "jsonParsed" }],
    }),
  });
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (!isRecord(payload) || !isRecord(payload.result)) return null;
  const value = payload.result.value;
  if (!isRecord(value) || !isRecord(value.data)) return null;
  const parsed = value.data.parsed;
  if (!isRecord(parsed) || !isRecord(parsed.info)) return null;
  const info = parsed.info;
  return {
    mintAuthority: str(info.mintAuthority),
    freezeAuthority: str(info.freezeAuthority),
    decimals: num(info.decimals),
    supplyRaw: num(info.supply),
  };
}

async function saveImage(mint: string, url: string | null): Promise<string | null> {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  try {
    const bytes = await getBuffer(url, 1_500_000);
    if (!bytes) return null;
    const ext = imageExt(bytes);
    if (!ext) return null;
    const filename = `${mint}.${ext}`;
    await writeFile(path.join(IMAGES, filename), bytes);
    return `/tokens/${filename}`;
  } catch (error) {
    console.warn("image skipped", mint, error instanceof Error ? error.message : error);
    return null;
  }
}

async function seedMint(mint: string): Promise<TokenSnapshot> {
  const gaps: string[] = [];
  const report = await getJson(`https://api.rugcheck.xyz/v1/tokens/${mint}/report`);
  if (!isRecord(report)) throw new Error("RugCheck report was not an object");

  const token = isRecord(report.token) ? report.token : {};
  const decimals = num(token.decimals) ?? 6;
  const supplyRaw = num(token.supply) ?? 0;
  const supplyUi = supplyRaw > 0 ? supplyRaw / 10 ** decimals : null;
  const meta = isRecord(report.tokenMeta) ? report.tokenMeta : {};
  const fileMeta = isRecord(report.fileMeta) ? report.fileMeta : {};
  const known = knownMap(report.knownAccounts);
  const creator = str(report.creator);

  let metadata: Record<string, unknown> = {};
  const uri = str(meta.uri);
  const metadataUrls = metadataGateways(uri);
  if (metadataUrls.length === 0) {
    gaps.push("No metadata URI on the RugCheck report.");
  } else {
    let loaded = false;
    for (const metadataUrl of metadataUrls) {
      try {
        const payload = await getJson(metadataUrl);
        if (isRecord(payload)) {
          metadata = payload;
          loaded = true;
          break;
        }
      } catch {
        // try the next gateway
      }
    }
    if (!loaded) {
      gaps.push("Token metadata JSON did not load. Description and links may be missing.");
    }
  }

  let graphRaw: unknown = [];
  try {
    const response = await request(
      `https://api.rugcheck.xyz/v1/tokens/${mint}/insiders/graph`,
    );
    if (!response.ok) {
      gaps.push(`Insider graph returned ${response.status}.`);
    } else {
      const length = num(response.headers.get("content-length"));
      if (length != null && length > 8_000_000) {
        gaps.push("Insider graph was too large to download. Cluster totals come from the report summary.");
      } else {
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.byteLength > 8_000_000) {
          gaps.push("Insider graph was too large to draw. Cluster totals come from the report summary.");
        } else {
          graphRaw = JSON.parse(bytes.toString("utf8")) as unknown;
        }
      }
    }
  } catch (error) {
    gaps.push(
      `Insider graph failed (${error instanceof Error ? error.message : "unknown"}).`,
    );
  }

  const graphs = parseGraphs(graphRaw)
    .map((graph) => ({ graph, pct: graphPct(graph, supplyRaw) }))
    .sort((a, b) => b.pct - a.pct);
  const reported = reportNetworks(report.insiderNetworks, supplyRaw).sort(
    (a, b) => b.pct - a.pct,
  );

  let cluster: Cluster | null = null;
  let networkCount = 0;
  let otherNetworksPct = 0;
  if (graphs.length > 0 && graphs[0]!.pct > 0.05) {
    cluster = buildCluster(graphs[0]!.graph, supplyRaw, creator, known);
    networkCount = graphs.length;
    otherNetworksPct = graphs.slice(1).reduce((sum, item) => sum + item.pct, 0);
  } else if (reported.length > 0 && reported[0]!.pct > 0.05) {
    const top = reported[0]!;
    cluster = {
      id: "report",
      type: top.type,
      walletCount: top.size,
      totalPct: top.pct,
      hubId: null,
      hubPct: 0,
      holdingMinPct: null,
      holdingMaxPct: null,
      truncated: false,
      nodes: [],
      links: [],
    };
    networkCount = reported.length;
    otherNetworksPct = reported.slice(1).reduce((sum, item) => sum + item.pct, 0);
    gaps.push("Wallet-level insider graph was empty. The cluster total is from the report summary.");
  }

  const poolsPayload = await getJson(
    `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=1`,
  );
  const pools =
    isRecord(poolsPayload) && Array.isArray(poolsPayload.data)
      ? poolsPayload.data.filter(isRecord)
      : [];
    const rankedPools = pools
    .map((pool) => {
      const attributes = isRecord(pool.attributes) ? pool.attributes : {};
      const volume = isRecord(attributes.volume_usd) ? (num(attributes.volume_usd.h24) ?? 0) : 0;
      return { attributes, reserve: num(attributes.reserve_in_usd) ?? 0, volume };
    })
    .sort((a, b) => {
      // A huge reserve with no trades is often a dead pool. Prefer one that still moves.
      if ((a.volume > 0) !== (b.volume > 0)) return b.volume > 0 ? 1 : -1;
      return b.reserve - a.reserve;
    });
  const best = rankedPools[0]?.attributes ?? {};
  const poolAddress = str(best.address);
  const poolCreated = str(best.pool_created_at);
  const priceUsd =
    num(best.base_token_price_usd) ?? num(best.token_price_usd) ?? num(report.price);
  const geckoMcap = num(best.market_cap_usd);
  const geckoFdv = num(best.fdv_usd);
  let marketCapUsd: number | null = null;
  let marketCapKind: TokenSnapshot["token"]["marketCapKind"] = null;
  if (geckoMcap != null && geckoMcap > 0) {
    marketCapUsd = geckoMcap;
    marketCapKind = "mcap";
  } else if (geckoFdv != null && geckoFdv > 0) {
    marketCapUsd = geckoFdv;
    marketCapKind = "fdv";
  } else if (priceUsd != null && supplyUi != null) {
    marketCapUsd = priceUsd * supplyUi;
    marketCapKind = "spot";
  }

  let candles: Candle[] = [];
  let candleResolution: string | null = null;
  let trades: Trade[] = [];
  if (!poolAddress) {
    gaps.push("GeckoTerminal had no pool, so there is no chart or trade list.");
  } else {
    try {
      const ohlcv = await fetchCandles(poolAddress, poolCreated);
      candles = ohlcv.candles;
      candleResolution = ohlcv.resolution;
      if (candles.length === 0) gaps.push("GeckoTerminal returned no candles.");
      else if (poolCreated) {
        const oldest = candles[0]!.t * 1000;
        const created = new Date(poolCreated).getTime();
        if (Number.isFinite(created) && oldest - created > 14 * 86_400_000) {
          gaps.push(
            "GeckoTerminal candles don’t reach pool creation. The chart starts later than the launch.",
          );
        }
      }
    } catch (error) {
      gaps.push(
        `Candles failed (${error instanceof Error ? error.message : "unknown"}).`,
      );
    }
    try {
      const tradePayload = await getJson(
        `https://api.geckoterminal.com/api/v2/networks/solana/pools/${poolAddress}/trades`,
      );
      trades = parseTrades(tradePayload, mint);
      if (trades.length === 0) gaps.push("GeckoTerminal returned no recent trades.");
    } catch (error) {
      gaps.push(
        `Trades failed (${error instanceof Error ? error.message : "unknown"}).`,
      );
    }
  }

  let rpc: Awaited<ReturnType<typeof fetchRpc>> = null;
  try {
    rpc = await fetchRpc(mint);
    if (!rpc) gaps.push("Solana RPC returned no mint account. Authorities are from RugCheck.");
  } catch (error) {
    gaps.push(
      `Solana RPC failed (${error instanceof Error ? error.message : "unknown"}). Authorities are from RugCheck.`,
    );
  }

  const mintAuthority = rpc ? rpc.mintAuthority : str(report.mintAuthority);
  const freezeAuthority = rpc ? rpc.freezeAuthority : str(report.freezeAuthority);

  const markets: Market[] = Array.isArray(report.markets)
    ? report.markets.flatMap((item) => {
        if (!isRecord(item) || !isRecord(item.lp)) return [];
        const lp = item.lp;
        return [
          {
            type: str(item.marketType) ?? "pool",
            baseUsd: num(lp.baseUSD),
            quoteUsd: num(lp.quoteUSD),
            lpLockedPct: num(lp.lpLockedPct),
          },
        ];
      })
    : [];
  const primary = [...markets].sort(
    (a, b) => (b.baseUsd ?? 0) + (b.quoteUsd ?? 0) - ((a.baseUsd ?? 0) + (a.quoteUsd ?? 0)),
  )[0];
  const primaryRaw = Array.isArray(report.markets)
    ? report.markets.find(
        (item) => isRecord(item) && str(item.marketType) === primary?.type,
      )
    : null;
  const lp = isRecord(primaryRaw) && isRecord(primaryRaw.lp) ? primaryRaw.lp : {};
  const lpLockedPct = primary?.lpLockedPct ?? null;
  const unlocked = num(lp.lpUnlocked);
  const currentSupply = num(lp.lpCurrentSupply);
  const burned =
    lpLockedPct != null &&
    lpLockedPct >= 99.5 &&
    ((currentSupply != null && currentSupply === 0) ||
      [...known.values()].some(
        (account) =>
          account.type === "LOCKER" &&
          (account.name?.toLowerCase().includes("burn") ||
            [...BURN].some((address) => account.name?.includes(address))),
      ) ||
      (unlocked === 0 && currentSupply === 0));

  const creatorBalanceRaw = num(report.creatorBalance);
  const creatorBalanceUi =
    creatorBalanceRaw != null ? creatorBalanceRaw / 10 ** decimals : null;
  const creatorBalancePct =
    creatorBalanceUi != null && supplyUi
      ? (creatorBalanceUi / supplyUi) * 100
      : null;
  const creatorSold = creator
    ? trades.some((trade) => trade.wallet === creator && trade.side === "sell")
    : null;

  const launchesRaw = Array.isArray(report.creatorTokens) ? report.creatorTokens : [];
  const pastLaunches: PastLaunch[] = [];
  let pastLaunchCount = 0;
  let quietLaunchCount = 0;
  for (const item of launchesRaw) {
    if (!isRecord(item)) continue;
    const launchMint = str(item.mint);
    if (!launchMint || launchMint === mint) continue;
    pastLaunchCount += 1;
    const marketCapUsd = num(item.marketCap);
    if (marketCapUsd != null && marketCapUsd < 1_000) quietLaunchCount += 1;
    if (pastLaunches.length < 24) {
      pastLaunches.push({
        mint: launchMint,
        createdAt: str(item.createdAt),
        marketCapUsd,
      });
    }
  }

  const holdersTop: Holder[] = Array.isArray(report.topHolders)
    ? report.topHolders.flatMap((item) => {
        if (!isRecord(item)) return [];
        const owner = str(item.owner) ?? str(item.address);
        const address = str(item.address);
        if (!owner || !address) return [];
        const account = known.get(owner) ?? known.get(address) ?? null;
        const pct = num(item.pct);
        if (pct == null) return [];
        return [
          {
            address,
            owner,
            pct,
            uiAmount: num(item.uiAmount) ?? 0,
            insider: item.insider === true,
            label: account?.name ?? null,
            kind: account?.type ?? "WALLET",
          },
        ];
      })
    : [];
  holdersTop.sort((a, b) => b.pct - a.pct);

  const risks: Risk[] = Array.isArray(report.risks)
    ? report.risks.flatMap((item) => {
        if (!isRecord(item)) return [];
        const name = str(item.name);
        const description = str(item.description);
        if (!name || !description) return [];
        return [
          {
            name,
            description,
            level: str(item.level) ?? "info",
            value: str(item.value),
          },
        ];
      })
    : [];

  const imageUrl = pinataUrl(str(metadata.image) ?? str(fileMeta.image));
  let image = await saveImage(mint, imageUrl);
  if (!image) {
    for (const ext of ["png", "jpg", "webp", "gif"]) {
      const filename = `${mint}.${ext}`;
      if (existsSync(path.join(IMAGES, filename))) {
        image = `/tokens/${filename}`;
        break;
      }
    }
  }

  const detectedAt = str(report.detectedAt);
  const createdAt =
    poolCreated && detectedAt
      ? new Date(poolCreated) < new Date(detectedAt)
        ? poolCreated
        : detectedAt
      : (poolCreated ?? detectedAt);

  const launchpad = isRecord(report.launchpad) ? str(report.launchpad.name) : null;
  const description = str(metadata.description) ?? str(fileMeta.description);
  let pump: PumpCurve | null = null;
  try {
    pump = await fetchPumpCurve(mint);
  } catch (error) {
    gaps.push(
      `Pump bonding curve failed (${error instanceof Error ? error.message : "unknown"}).`,
    );
  }

  const snapshot: TokenSnapshot = {
    schemaVersion: 1,
    mint,
    fetchedAt: new Date().toISOString(),
    token: {
      name: str(meta.name) ?? str(metadata.name) ?? "Unknown",
      symbol: str(meta.symbol) ?? str(metadata.symbol) ?? "—",
      image,
      description,
      decimals: rpc?.decimals ?? decimals,
      supplyUi,
      priceUsd,
      marketCapUsd,
      marketCapKind,
      liquidityUsd: num(best.reserve_in_usd) ?? num(report.totalMarketLiquidity),
      holders: num(report.totalHolders),
      createdAt,
      links: collectLinks(metadata),
      launchpad,
    },
    poolAddress,
    pump,
    authorities: {
      mintAuthority,
      freezeAuthority,
      metadataMutable: typeof meta.mutable === "boolean" ? meta.mutable : null,
      rpcConfirmed: rpc != null,
    },
    liquidity: {
      lpLockedPct,
      burned: lpLockedPct == null ? null : burned,
      totalLpProviders: num(report.totalLPProviders),
      markets: markets.slice(0, 6),
    },
    creator: {
      address: creator,
      balanceUi: creatorBalanceUi,
      balancePct: creatorBalancePct,
      sold: creator ? creatorSold : null,
      pastLaunchCount,
      quietLaunchCount,
      pastLaunches,
    },
    risks,
    scoreNormalised: num(report.score_normalised),
    holdersTop: holdersTop.slice(0, 20),
    cluster,
    networkCount,
    otherNetworksPct,
    candles,
    candleResolution,
    trades,
    gaps,
  };

  if (!isSnapshot(snapshot)) throw new Error("Built snapshot failed validation");
  return snapshot;
}

async function patchLinks(): Promise<void> {
  const files = readdirSync(FIXTURES).filter((file) => file.endsWith(".json"));
  for (const file of files) {
    const mint = file.slice(0, -".json".length);
    const full = path.join(FIXTURES, file);
    const snapshot = JSON.parse(readFileSync(full, "utf8")) as TokenSnapshot;
    process.stdout.write(`\n→ ${snapshot.token?.symbol ?? mint}\n`);
    try {
      const pools = await getJson(
        `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools?page=1`,
      );
      snapshot.poolAddress = pickPoolAddress(pools);
      snapshot.pump = await fetchPumpCurve(mint);
      await writeFile(full, `${JSON.stringify(snapshot)}\n`);
      const pump = snapshot.pump;
      console.log(
        `  pool=${snapshot.poolAddress ?? "none"}  pump=${pump ? (pump.graduated ? "graduated" : `${pump.progressPct.toFixed(1)}%`) : "no"}`,
      );
    } catch (error) {
      console.error(`  FAILED ${error instanceof Error ? error.message : error}`);
      process.exitCode = 1;
    }
  }
}

async function main(): Promise<void> {
  await mkdir(FIXTURES, { recursive: true });
  await mkdir(IMAGES, { recursive: true });
  if (process.argv.includes("--links")) {
    await patchLinks();
    return;
  }
  const only = process.argv.slice(2);
  const mints = only.length > 0 ? MINTS.filter((mint) => only.includes(mint)) : MINTS;
  if (mints.length === 0) throw new Error("No matching mints");
  const written: string[] = [];
  const failed: string[] = [];

  for (const mint of mints) {
    process.stdout.write(`\n→ ${mint}\n`);
    try {
      const snapshot = await seedMint(mint);
      await writeFile(
        path.join(FIXTURES, `${mint}.json`),
        `${JSON.stringify(snapshot)}\n`,
      );
      written.push(mint);
      const cluster = snapshot.cluster
        ? `${snapshot.cluster.totalPct.toFixed(1)}% / ${snapshot.cluster.walletCount}`
        : "no cluster";
      console.log(
        `  ${snapshot.token.symbol}  mcap=${snapshot.token.marketCapUsd?.toFixed?.(0) ?? "?"}  cluster=${cluster}  candles=${snapshot.candles.length}  trades=${snapshot.trades.length}  gaps=${snapshot.gaps.length}`,
      );
      for (const gap of snapshot.gaps) console.log(`  gap: ${gap}`);
    } catch (error) {
      failed.push(mint);
      console.error(`  FAILED ${error instanceof Error ? error.message : error}`);
    }
  }

  const catalog =
    only.length > 0
      ? MINTS.filter((mint) => written.includes(mint) || !only.includes(mint))
      : written;
  await writeFile(path.join(ROOT, "data", "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(`\nWrote ${written.length} fixtures. Failed: ${failed.length}.`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
