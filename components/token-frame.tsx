"use client";

import { cn } from "cn";
import { useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import {
  notifyTab,
  parseTab,
  subscribeTab,
  tabHref,
  tabSnapshot,
  TOKEN_TABS,
  type TokenTab,
} from "@/lib/tabs";

function writeTab(mint: string, tab: TokenTab) {
  const href = tabHref(mint, tab);
  const here = `${window.location.pathname}${window.location.search}`;
  if (here === href) return;
  // Next patches pushState and treats a query change as a route load.
  History.prototype.replaceState.call(window.history, window.history.state, "", href);
  notifyTab();
}

export function TokenFrame({
  mint,
  header,
  aside,
  panels,
}: {
  mint: string;
  header: ReactNode;
  aside: ReactNode;
  panels: Record<TokenTab, ReactNode>;
}) {
  const tab = parseTab(useSyncExternalStore(subscribeTab, tabSnapshot, () => ""));
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.dataset.tab = tab;
  }, [tab, mint]);

  function select(next: TokenTab) {
    if (next === tab) return;
    document.documentElement.dataset.tab = next;
    setAnimate(true);
    writeTab(mint, next);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <div className="hidden shrink-0 border-b border-border px-4 py-2 md:block">
        <TabLinks mint={mint} tab={tab} onSelect={select} variant="segmented" />
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div id="content" className="min-h-0 overflow-y-auto">
          {TOKEN_TABS.map((item) => (
            <div
              key={item.id}
              data-panel={item.id}
              role="tabpanel"
              id={`panel-${item.id}`}
              aria-label={item.label}
              className={cn(
                "px-4 py-4 sm:px-5",
                tab === item.id ? "block" : "hidden",
                tab === item.id && animate && "tab-swap",
              )}
            >
              {panels[item.id]}
            </div>
          ))}
        </div>
        <aside className="hidden min-h-0 overflow-y-auto border-l border-border p-4 lg:block">
          {aside}
        </aside>
      </div>
      <div className="shrink-0 border-t border-border pb-[env(safe-area-inset-bottom)] md:hidden">
        <TabLinks mint={mint} tab={tab} onSelect={select} variant="bar" />
      </div>
    </div>
  );
}

function TabLinks({
  mint,
  tab,
  onSelect,
  variant,
}: {
  mint: string;
  tab: TokenTab;
  onSelect: (next: TokenTab) => void;
  variant: "segmented" | "bar";
}) {
  function onKeyDown(event: React.KeyboardEvent) {
    const index = TOKEN_TABS.findIndex((item) => item.id === tab);
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % TOKEN_TABS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + TOKEN_TABS.length) % TOKEN_TABS.length;
    } else {
      return;
    }
    event.preventDefault();
    const id = TOKEN_TABS[next]!.id;
    onSelect(id);
    document.getElementById(`tab-${variant}-${id}`)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Token sections"
      onKeyDown={onKeyDown}
      className={
        variant === "segmented"
          ? "inline-flex rounded-full bg-muted p-1"
          : "grid grid-cols-5"
      }
    >
      {TOKEN_TABS.map((item) => {
        const selected = item.id === tab;
        return (
          <a
            key={item.id}
            id={`tab-${variant}-${item.id}`}
            role="tab"
            href={tabHref(mint, item.id)}
            aria-selected={selected}
            aria-controls={`panel-${item.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              ) {
                return;
              }
              event.preventDefault();
              onSelect(item.id);
            }}
            className={
              variant === "segmented"
                ? cn(
                    "inline-flex h-8 items-center rounded-full px-3 text-sm transition-colors duration-150",
                    selected
                      ? "bg-card text-foreground shadow-[var(--elevation-raised)]"
                      : "text-muted-foreground hover:text-foreground",
                  )
                : cn(
                    "flex h-12 items-center justify-center px-1 text-[11px] tracking-[-0.01em]",
                    selected
                      ? "font-medium text-foreground shadow-[inset_0_2px_0_var(--brand)]"
                      : "text-muted-foreground",
                  )
            }
          >
            {variant === "segmented" ? item.label : item.short}
          </a>
        );
      })}
    </div>
  );
}
