import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { assessToken } from "@/lib/analysis/verdict";
import type { TokenSnapshot } from "@/lib/types";

const fixturesDir = path.join(process.cwd(), "data", "fixtures");

function loadAll(): TokenSnapshot[] {
  return fs
    .readdirSync(fixturesDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(fs.readFileSync(path.join(fixturesDir, file), "utf8")) as TokenSnapshot);
}

test("every demo mint gets a bounded verdict and never says safe", () => {
  const snapshots = loadAll();
  assert.equal(snapshots.length, 10);
  for (const snapshot of snapshots) {
    const verdict = assessToken(snapshot);
    assert.ok(verdict.score >= 0 && verdict.score <= 100, snapshot.token.symbol);
    assert.ok(verdict.reasons.length >= 2 && verdict.reasons.length <= 4, snapshot.token.symbol);
    assert.equal(/safe/i.test(verdict.headline), false, snapshot.token.symbol);
    for (const reason of verdict.reasons) {
      assert.equal(/safe/i.test(reason.text), false);
    }
  }
});

test("LIBRA and MELANIA read as rugs, Bonk does not", () => {
  const bySymbol = new Map(loadAll().map((snapshot) => [snapshot.token.symbol, snapshot]));
  const libra = assessToken(bySymbol.get("LIBRA")!);
  const melania = assessToken(bySymbol.get("MELANIA")!);
  const bonk = assessToken(bySymbol.get("Bonk")!);

  assert.equal(libra.level, "red");
  assert.equal(melania.level, "red");
  assert.match(libra.headline, /Rugged|Likely rug/);
  assert.match(melania.headline, /Rugged|Likely rug/);

  assert.notEqual(bonk.level, "red");
  assert.equal(/Rugged|Likely rug/i.test(bonk.headline), false);
});
