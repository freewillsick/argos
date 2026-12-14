export const TOKEN_TABS = [
  { id: "overview", label: "Overview", short: "Overview" },
  { id: "bundles", label: "Bundles map", short: "Bundles" },
  { id: "chart", label: "Chart replay", short: "Chart" },
  { id: "holders", label: "Holders", short: "Holders" },
  { id: "story", label: "Story", short: "Story" },
] as const;

export type TokenTab = (typeof TOKEN_TABS)[number]["id"];

const TAB_IDS = new Set<string>(TOKEN_TABS.map((tab) => tab.id));

export function parseTab(value: string | null | undefined): TokenTab {
  if (value && TAB_IDS.has(value)) return value as TokenTab;
  return "overview";
}

/** Overview stays on the clean path. Every other tab is shareable. */
export function tabHref(mint: string, tab: TokenTab): string {
  if (tab === "overview") return `/t/${mint}`;
  return `/t/${mint}?tab=${tab}`;
}

const TAB_EVENT = "argos-tab";

export function subscribeTab(onStoreChange: () => void): () => void {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener(TAB_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener(TAB_EVENT, onStoreChange);
  };
}

export function tabSnapshot(): string {
  return new URLSearchParams(window.location.search).get("tab") ?? "";
}

export function notifyTab(): void {
  window.dispatchEvent(new Event(TAB_EVENT));
}
