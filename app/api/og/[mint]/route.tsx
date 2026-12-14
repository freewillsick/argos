import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

import { bundleExplanation } from "@/lib/analysis/bundle";
import { verdictFor } from "@/lib/analysis/verdict";
import { getProvider } from "@/lib/data";
import { formatPct } from "@/lib/format";
import { isMintAddress } from "@/lib/mint";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/og/[mint]">,
) {
  const { mint } = await ctx.params;
  const snapshot = isMintAddress(mint) ? safeGet(mint) : null;

  if (!snapshot) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            background: "#121714",
            color: "#f3f6f1",
            fontSize: 64,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Argos
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }

  const verdict = verdictFor(snapshot);
  const cluster = snapshot.cluster;
  const image = dataUri(snapshot.token.image);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#121714",
          color: "#f3f6f1",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              border: "2px solid #f3f6f1",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: 999, background: "#d6ee55" }} />
          </div>
          Argos
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 48 }}>
          {image ? (
            // next/og accepts a data URL here. The file is read on the server.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt=""
              width={88}
              height={88}
              style={{ borderRadius: 999, objectFit: "cover" }}
            />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: -1.5 }}>
              {snapshot.token.name}
            </div>
            <div style={{ fontSize: 28, color: "#b7c4b8" }}>{snapshot.token.symbol}</div>
          </div>
        </div>
        <div style={{ marginTop: 36, fontSize: 34, lineHeight: 1.25, maxWidth: 980 }}>
          {verdict.line}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
          {verdict.flags.slice(0, 3).map((flag) => (
            <div
              key={flag.id}
              style={{
                fontSize: 22,
                background: "#243028",
                borderRadius: 999,
                padding: "8px 16px",
              }}
            >
              {flag.label}
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, color: "#b7c4b8" }}>Linked wallets</div>
            <div style={{ fontSize: 72, fontWeight: 600, color: "#d6ee55", letterSpacing: -2 }}>
              {cluster ? formatPct(cluster.totalPct) : "None"}
            </div>
          </div>
          <div style={{ fontSize: 22, color: "#b7c4b8", maxWidth: 520 }}>
            {cluster
              ? bundleExplanation(cluster, snapshot.networkCount, snapshot.otherNetworksPct).slice(0, 110)
              : "No linked cluster in this snapshot."}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}

function safeGet(mint: string) {
  try {
    return getProvider().get(mint);
  } catch {
    return null;
  }
}

function dataUri(src: string | null): string | null {
  if (!src || !src.startsWith("/tokens/")) return null;
  const file = path.join(process.cwd(), "public", src);
  try {
    const bytes = readFileSync(file);
    const ext = path.extname(file).slice(1);
    const mime = ext === "jpg" ? "jpeg" : ext;
    return `data:image/${mime};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
