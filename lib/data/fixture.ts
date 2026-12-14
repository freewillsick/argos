import fs from "node:fs";
import path from "node:path";

import { isMintAddress } from "@/lib/mint";
import type { TokenSnapshot } from "@/lib/types";
import { isSnapshot } from "@/lib/validate";

import type { TokenDataProvider } from "./provider";

const fixturesDir = path.join(process.cwd(), "data", "fixtures");
const catalogPath = path.join(process.cwd(), "data", "catalog.json");

function readCatalog(): string[] {
  if (!fs.existsSync(catalogPath)) return [];
  const parsed: unknown = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string");
}

export function listFixtureMints(): string[] {
  if (!fs.existsSync(fixturesDir)) return [];
  const files = fs
    .readdirSync(fixturesDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .filter(isMintAddress);
  const available = new Set(files);
  const ordered = readCatalog().filter((mint) => available.has(mint));
  for (const mint of files) {
    if (!ordered.includes(mint)) ordered.push(mint);
  }
  return ordered;
}

export function readFixture(mint: string): TokenSnapshot | null {
  if (!isMintAddress(mint)) return null;
  const file = path.join(fixturesDir, `${mint}.json`);
  if (!file.startsWith(fixturesDir) || !fs.existsSync(file)) return null;
  const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!isSnapshot(parsed)) return null;
  return parsed;
}

export class FixtureProvider implements TokenDataProvider {
  readonly id = "fixture" as const;

  list(): TokenSnapshot[] {
    return listFixtureMints()
      .map((mint) => readFixture(mint))
      .filter((snapshot): snapshot is TokenSnapshot => snapshot != null);
  }

  get(mint: string): TokenSnapshot | null {
    return readFixture(mint);
  }
}
