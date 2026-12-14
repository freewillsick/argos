const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isMintAddress(value: string): boolean {
  return BASE58.test(value);
}

/**
 * Pull a single mint out of a raw paste.
 * Traders paste the address, or a pump.fun / explorer URL that contains it.
 */
export function parseMintInput(raw: string):
  | { ok: true; mint: string }
  | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) {
    return { ok: false, error: "Paste a mint address first." };
  }
  if (isMintAddress(text)) return { ok: true, mint: text };

  const found = text.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) ?? [];
  const unique = [...new Set(found)];
  if (unique.length === 1) return { ok: true, mint: unique[0]! };
  if (unique.length > 1) {
    return { ok: false, error: "That paste has more than one address. Paste a single mint." };
  }
  return {
    ok: false,
    error: "That isn’t a Solana mint. They’re base58, usually 32–44 characters.",
  };
}
