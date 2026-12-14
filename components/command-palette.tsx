"use client";

import { Dialog } from "radix-ui";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";

import { TokenImage } from "@/components/token-card";
import type { NavToken } from "@/lib/nav";
import { parseMintInput } from "@/lib/mint";
import { readRecent } from "@/lib/recent";
import { shortAddress } from "@/lib/format";

type Row = {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  image: string | null;
};

function tokenRow(token: NavToken): Row {
  return {
    id: token.mint,
    href: `/t/${token.mint}`,
    title: token.symbol,
    subtitle: token.name,
    image: token.image,
  };
}

export function CommandPalette({
  open,
  onOpenChange,
  catalog,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: NavToken[];
}) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery("");
      setActive(0);
      setRecent(readRecent());
    }
  }

  const { groups, rows } = useMemo(() => {
    const byMint = new Map(catalog.map((token) => [token.mint, token]));
    const q = query.trim().toLowerCase();
    const grouped: { label: string; rows: Row[] }[] = [];

    if (!q) {
      const recentRows = recent
        .map((mint) => byMint.get(mint))
        .filter((token): token is NavToken => token != null)
        .map(tokenRow);
      if (recentRows.length > 0) grouped.push({ label: "Recent", rows: recentRows });
      grouped.push({ label: "Examples", rows: catalog.map(tokenRow) });
    } else {
      const matches = catalog.filter((token) => {
        return (
          token.symbol.toLowerCase().includes(q) ||
          token.name.toLowerCase().includes(q) ||
          token.mint.toLowerCase().includes(q)
        );
      });
      if (matches.length > 0) {
        grouped.push({ label: "Matches", rows: matches.map(tokenRow) });
      }
      const parsed = parseMintInput(query);
      if (parsed.ok && !matches.some((token) => token.mint === parsed.mint)) {
        grouped.push({
          label: "Mint",
          rows: [
            {
              id: parsed.mint,
              href: `/t/${parsed.mint}`,
              title: shortAddress(parsed.mint, 4, 4),
              subtitle: "Not in the demo set. Open it anyway.",
              image: null,
            },
          ],
        });
      }
    }

    return { groups: grouped, rows: grouped.flatMap((group) => group.rows) };
  }, [catalog, query, recent]);

  const [seenQuery, setSeenQuery] = useState(query);
  if (query !== seenQuery) {
    setSeenQuery(query);
    setActive(0);
  }

  function go(row: Row | undefined) {
    if (!row) return;
    onOpenChange(false);
    if (window.location.pathname !== row.href) router.push(row.href);
  }

  const activeRow = rows[active];
  const activeGroup = activeRow
    ? groups.find((group) => group.rows.includes(activeRow))
    : undefined;
  const activeId =
    activeRow && activeGroup ? `${listId}-${activeGroup.label}-${activeRow.id}` : undefined;
  const parsed = query.trim() ? parseMintInput(query) : null;
  const hint =
    rows.length === 0 && parsed && !parsed.ok ? parsed.error : null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[500] bg-black/45" />
        <Dialog.Content
          className="surface fixed top-[12vh] left-1/2 z-[500] w-[min(32rem,calc(100%-1.5rem))] -translate-x-1/2 p-2 outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <Dialog.Title className="sr-only">Paste a mint</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search the demo set or paste a Solana mint.
          </Dialog.Description>
          <input
            ref={inputRef}
            value={query}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Mint, symbol, or a pump.fun link"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => (rows.length === 0 ? 0 : (index + 1) % rows.length));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) =>
                  rows.length === 0 ? 0 : (index - 1 + rows.length) % rows.length,
                );
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(rows[active]);
              }
            }}
            className="h-11 w-full bg-transparent px-3 font-mono text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
          <ul id={listId} role="listbox" className="max-h-[min(24rem,50dvh)] overflow-y-auto">
            {groups.map((group) => (
              <li key={group.label} role="presentation">
                <p className="px-3 pt-3 pb-1 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  {group.label}
                </p>
                <ul role="presentation">
                  {group.rows.map((row) => {
                    const index = rows.indexOf(row);
                    const selected = index === active;
                    const optionId = `${listId}-${group.label}-${row.id}`;
                    return (
                      <li key={`${group.label}-${row.id}`} role="presentation">
                        <button
                          id={optionId}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => go(row)}
                          className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left ${
                            selected ? "bg-muted" : ""
                          }`}
                        >
                          <TokenImage src={row.image} name={row.title} size={28} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono text-sm">{row.title}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {row.subtitle}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
          {hint ? (
            <p id={`${listId}-hint`} className="px-3 py-3 text-sm text-destructive">
              {hint}
            </p>
          ) : (
            <p id={`${listId}-hint`} className="px-3 py-2 text-xs text-muted-foreground">
              ↑↓ to move. Enter to open. Nothing is signed.
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
