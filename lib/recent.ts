const KEY = "argos.recent";
const EVENT = "argos-recent";
const LIMIT = 8;

function parse(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string").slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function subscribeRecent(onStoreChange: () => void): () => void {
  window.addEventListener(EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function recentSnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  return parse(recentSnapshot());
}

export function writeRecent(mint: string): void {
  const next = [mint, ...readRecent().filter((item) => item !== mint)].slice(0, LIMIT);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Private mode can refuse storage. The links still work for this visit.
  }
}
