const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatPct(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 99.95) return `${Math.round(value)}%`;
  const digits = abs >= 10 ? 1 : abs >= 1 ? 1 : 2;
  return `${value.toFixed(digits)}%`;
}

/** Format `value` in the same unit as `scale`, so a count-up doesn't jump from $k to $M. */
export function formatUsdAt(value: number, scale: number): string {
  const abs = Math.abs(scale);
  const sign = value < 0 ? "−" : "";
  const n = Math.abs(value);
  if (abs >= 1e9) return `${sign}$${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(n / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
  if (abs >= 1) return `${sign}$${n.toFixed(2)}`;
  return formatUsd(value);
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
  if (abs >= 1) return `${sign}$${abs.toFixed(2)}`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toPrecision(2)}`;
}

/** Age of `createdAt` as of the snapshot, so the page does not depend on the clock. */
export function formatAge(
  createdAt: string | null,
  asOfIso: string,
): string {
  if (!createdAt) return "Age unknown";
  const ms = new Date(asOfIso).getTime() - new Date(createdAt).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "Age unknown";
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m old`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h old`;
  const days = Math.floor(hours / 24);
  if (days < 45) return `${days}d old`;
  const months = Math.floor(days / 30);
  if (months < 24) return `${months}mo old`;
  const years = Math.floor(days / 365);
  return `${years}y old`;
}

export function formatSnapshotDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatClock(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.getUTCDate();
  const mon = MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${day} ${mon} ${year}, ${hh}:${mm} UTC`;
}

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function shortAddress(value: string, head = 4, tail = 4): string {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function marketCapLabel(
  kind: "mcap" | "fdv" | "spot" | null,
): string {
  if (kind === "fdv") return "FDV";
  return "Market cap";
}
