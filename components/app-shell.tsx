"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

import { CommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import type { NavToken } from "@/lib/nav";
import { isMintAddress } from "@/lib/mint";
import { recentSnapshot, subscribeRecent, writeRecent } from "@/lib/recent";
import { cn } from "cn";

function currentMint(pathname: string): string | null {
  const match = pathname.match(/^\/t\/([^/]+)/);
  if (!match) return null;
  const mint = decodeURIComponent(match[1]);
  return isMintAddress(mint) ? mint : null;
}

function pickQuick(catalog: NavToken[], recent: string[], current: string | null): NavToken[] {
  const byMint = new Map(catalog.map((token) => [token.mint, token]));
  const ids: string[] = [];
  const push = (id: string) => {
    if (byMint.has(id) && !ids.includes(id)) ids.push(id);
  };
  if (current) push(current);
  for (const id of recent) push(id);
  for (const token of catalog) push(token.mint);
  return ids.slice(0, 4).map((id) => byMint.get(id)!);
}

export function AppShell({
  catalog,
  children,
}: {
  catalog: NavToken[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  const stored = useSyncExternalStore(subscribeRecent, recentSnapshot, () => "[]");
  const recent = useMemo(() => readRecentFrom(stored), [stored]);
  const current = currentMint(pathname);

  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setOpen((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (current) writeRecent(current);
  }, [current]);

  useLayoutEffect(() => {
    if (!pathname.startsWith("/t/")) delete document.documentElement.dataset.tab;
  }, [pathname]);

  const quick = pickQuick(catalog, recent, current);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0">
        <div className="frame flex h-14 items-center gap-2 border-b border-border sm:gap-3">
          <Wordmark />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 text-left text-sm text-muted-foreground md:max-w-xs"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">Paste a mint</span>
            <kbd className="hidden shrink-0 font-mono text-[11px] tracking-[0.04em] text-muted-foreground sm:inline">
              <span className="mod-apple">⌘K</span>
              <span className="mod-other">Ctrl K</span>
            </kbd>
          </button>
          <nav aria-label="Tokens" className="hidden min-w-0 items-center gap-1 xl:flex">
            {quick.map((token) => (
              <QuickLink key={token.mint} token={token} active={token.mint === current} />
            ))}
          </nav>
          <ThemeToggle />
        </div>
        <nav
          aria-label="Tokens"
          className="frame no-scrollbar flex gap-1.5 overflow-x-auto py-2 xl:hidden"
        >
          {quick.map((token) => (
            <QuickLink key={token.mint} token={token} active={token.mint === current} />
          ))}
        </nav>
      </header>
      <div className="frame flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      <CommandPalette open={open} onOpenChange={setOpen} catalog={catalog} />
    </div>
  );
}

function readRecentFrom(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function QuickLink({ token, active }: { token: NavToken; active: boolean }) {
  return (
    <Link
      href={`/t/${token.mint}`}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-full px-2.5 font-mono text-xs transition-colors duration-150",
        active
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {token.symbol}
    </Link>
  );
}
