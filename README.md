# Argos

Argos is a free, read-only way to look at a Solana memecoin before you trust the chart. Paste a mint address. You get a plain-words verdict, a map of linked wallets, a rug check, a chart you can replay, the token’s own story, and the largest holders.

There is no wallet connect, no trading, and no account. The demo runs entirely on saved snapshots, so it works with zero environment variables.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home page lists the demo mints. Paste any of those addresses, or click a card. A mint that isn’t in the set gets a short explanation and the same list.

```bash
npm run lint
npm run typecheck
npm run build
```

## Refresh the snapshots

`scripts/seed.ts` reads public, keyless APIs and writes one JSON file per mint to `data/fixtures/<mint>.json`. It pauses between calls and backs off when a source says to slow down.

```bash
npm run seed
```

To refresh a few mints without walking the whole list:

```bash
npx tsx scripts/seed.ts <mint> <mint>
```

The script also writes `data/catalog.json` (the order of the demo grid) and token images under `public/tokens/`.

## Where the numbers come from

| Question | Source |
| --- | --- |
| Creator, authorities, LP lock, top holders, insider networks, the creator’s other mints | [RugCheck](https://api.rugcheck.xyz) public report and insider graph |
| Pools, price, market cap or FDV, candles, the last trades | [GeckoTerminal](https://api.geckoterminal.com) public API |
| Mint and freeze authority, as a check on the report | Solana public RPC `getAccountInfo` |
| Description, image, links | The token’s metadata JSON when a public gateway returns it. Otherwise RugCheck’s `fileMeta`. |

Nothing here is paid. `getTokenLargestAccounts` is not called. The public RPC rate-limits that method, and RugCheck already returns the top holders.

What those sources do **not** give you, and a paid provider would:

- A wallet map for insider networks bigger than RugCheck’s public graph cap (about 2,000 accounts). The report still has a count. Argos does not turn a broken percent into a bundle.
- Candle history all the way back to pool creation for older coins. GeckoTerminal often stops short, or refuses the next page. The chart says so.
- Full trade history and a real “top traders” list. The demo keeps the last trades GeckoTerminal returns (up to 300). Birdeye or Helius would cover the life of the pool and label wallets.
- A written story from X. The story card is the token’s own metadata, with a TODO for a later Grok summary that can search X.

`.env.example` lists `HELIUS_API_KEY`, `BIRDEYE_API_KEY`, and `DATA_PROVIDER`. With nothing set, the app uses `FixtureProvider`. `DATA_PROVIDER=helius` or `birdeye` hits a stub that explains it isn’t wired, so a key sitting in the environment cannot silently replace the demo.

## How a verdict is chosen

`assessToken` in `lib/analysis/verdict.ts` is the only place the headline and the 0–100 risk score are decided. Higher means more risk. The hero never says “safe”. The calmest line is “No major red flags”, with a “Not financial advice” note under it.

Points come from the snapshot:

- Price drop from the high in the saved candles: 6 at 50%, 12 at 65%, 26 at 80%, 34 at 90%.
- LP unlocked (not burned, under 5% locked): 28. Thin lock under 50%: 14.
- Top 10 wallets, skipping pools and lockers: 8 at 35%, 14 at 50%, 24 at 70%.
- A linked network we trust (holding between 1% and 100%, with a wallet map): 8 at 4%, 16 at 8%, 24 at 15%. A figure over 100% is ignored.
- Extra 18 when a real bundle (8% or more) also fell 85% or more.
- Mint authority still on: 22. Freeze authority: 14. Creator sold: 12. Creator still holds 5% or more: 10.
- Up to two RugCheck “danger” flags: 10 each. Up to two “warn” flags: 4 each.

The headline, in order:

- **Rugged** when a bundle fell 85% or more, or unlocked LP plus a top 10 of 50% fell 70% or more, or a 90% drop lands with a heavy top 10, unlocked LP, or a creator sale.
- **Likely rug / high risk** when the score is 60 or more and it is not already Rugged.
- **Bundled: N wallets hold X%** when a trusted network holds at least 8%.
- **Caution** when the score is 25 or more.
- **No major red flags** otherwise.

“Creator sold” is only a recorded sell from the creator wallet. “LP burned” is only the burned flag, not a lock. Past launches under $1k stay quiet, not rugs. `npm run check` runs these rules against the ten demo snapshots.

## Decisions worth knowing

- The shell sits in one centred column (about 70% of a desktop viewport, capped at 1160px). The column only sets width and padding; the window scrolls. The top bar stays sticky and holds the mark, a mint search (⌘K or Ctrl K), recent or example tokens, and the theme toggle. A token keeps its sections on one page: identity, stats, verdict, curve, and outbound links stay in the header. Overview, Bundles map, Chart replay, Holders, and Story are tabs. The open tab is the `tab` query, so a link can point at it, and switching tabs does not reload the page. The home page keeps a small orbiting wallet map and a moving row of the demo set. Both stop when motion is reduced.
- Light and dark both ship. The default follows the system and a header toggle remembers the choice. The accent is one CSS variable, `--brand`, in `app/globals.css`, retuned for each theme.
- UI components are shadcn/ui on Radix. Motion is CSS and a short count-up on the cluster percent. The wallet map settles with `d3-force`. The chart replays on a canvas. `prefers-reduced-motion` skips the settle and the count.
- A pasted pump.fun or explorer link is accepted when it contains one mint.
- Market cap is labeled FDV when GeckoTerminal only returned FDV.
- Clusters under 1%, or a holding figure above 100% with no wallet map, are not drawn and are not called a bundle.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/).

```
type(scope): short imperative subject
```

Types are lowercase: `feat`, `fix`, `refactor`, `chore`, `docs`, `style`, `perf`, `test`.

Scopes name the area: `ui`, `map`, `chart`, `og`, `data`, `seed`. Leave the scope off when the change is not tied to one area.

The subject is short and imperative, with no trailing period. Put the reason in the body when the subject does not say it.
