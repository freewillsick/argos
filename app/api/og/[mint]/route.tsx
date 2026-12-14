import { readFileSync } from "node:fs";
import path from "node:path";

import { ImageResponse } from "next/og";

import { presentCluster } from "@/lib/analysis/bundle";
import { verdictFor, type VerdictTone } from "@/lib/analysis/verdict";
import { getProvider } from "@/lib/data";
import { formatPct } from "@/lib/format";
import { isMintAddress } from "@/lib/mint";

const toneFill: Record<VerdictTone, { bg: string; fg: string; label: string }> = {
  clean: { bg: "#243228", fg: "#d6ee55", label: "Clean" },
  bundled: { bg: "#3a3018", fg: "#f0c14a", label: "Bundled" },
  rugged: { bg: "#3a201c", fg: "#ff8a78", label: "Rugged" },
  watch: { bg: "#2a302c", fg: "#d5ddd6", label: "Watch" },
};

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/og/[mint]">,
) {
  const { mint } = await ctx.params;
  const snapshot = isMintAddress(mint) ? safeGet(mint) : null;

  if (!snapshot) {
    return new ImageResponse(<MarkCard />, { width: 1200, height: 630 });
  }

  const verdict = verdictFor(snapshot);
  const presented = presentCluster(snapshot);
  const tone = toneFill[verdict.tone];
  const clusterPct =
    presented.cluster && !presented.unreliable
      ? formatPct(presented.cluster.totalPct)
      : "—";
  const image = dataUri(mint, snapshot.token.image);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#101612",
          color: "#f4f7f2",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 600 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                border: "2px solid #f4f7f2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: 999, background: "#d6ee55" }} />
            </div>
            Argos
          </div>
          <div
            style={{
              display: "flex",
              background: tone.bg,
              color: tone.fg,
              borderRadius: 999,
              padding: "10px 18px",
              fontSize: 26,
              fontWeight: 600,
            }}
          >
            {tone.label}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 48 }}>
          {image ? (
            // next/og renders this on the server from a local data URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image}
              alt=""
              width={104}
              height={104}
              style={{ borderRadius: 999, objectFit: "cover" }}
            />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, color: "#b7c4b8" }}>{snapshot.token.symbol}</div>
            <div style={{ fontSize: 56, fontWeight: 600, letterSpacing: -1.4, lineHeight: 1.05 }}>
              {snapshot.token.name}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 36,
            fontSize: 40,
            lineHeight: 1.2,
            letterSpacing: -0.6,
            maxWidth: 1040,
          }}
        >
          {verdict.line}
        </div>

        <div style={{ marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, color: "#b7c4b8" }}>Linked wallets</div>
            <div style={{ fontSize: 92, fontWeight: 600, color: "#d6ee55", letterSpacing: -3, lineHeight: 1 }}>
              {clusterPct}
            </div>
          </div>
          <div style={{ fontSize: 22, color: "#8ea094" }}>Read-only · argos</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}

function MarkCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#101612",
        color: "#f4f7f2",
        fontSize: 72,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      Argos
    </div>
  );
}

function safeGet(mint: string) {
  try {
    return getProvider().get(mint);
  } catch {
    return null;
  }
}

const TOKEN_IMAGE_EXT = [".png", ".jpg", ".jpeg", ".webp"] as const;

/** Only a file named for this mint, inside public/tokens, may be read. */
function dataUri(mint: string, src: string | null): string | null {
  if (!isMintAddress(mint) || !src) return null;
  const ext = TOKEN_IMAGE_EXT.find((item) => src === `/tokens/${mint}${item}`);
  if (!ext) return null;
  const tokensDir = path.resolve(process.cwd(), "public", "tokens");
  const file = path.resolve(tokensDir, `${mint}${ext}`);
  if (file !== path.join(tokensDir, `${mint}${ext}`)) return null;
  try {
    const bytes = readFileSync(file);
    const mime = ext === ".jpg" || ext === ".jpeg" ? "jpeg" : ext.slice(1);
    return `data:image/${mime};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
