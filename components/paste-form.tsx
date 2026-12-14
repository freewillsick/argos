"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { parseMintInput } from "@/lib/mint";

export function PasteForm() {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = parseMintInput(value);
        if (!parsed.ok) {
          setError(parsed.error);
          return;
        }
        setError(null);
        setPending(true);
        router.push(`/t/${parsed.mint}`);
      }}
    >
      <label htmlFor={inputId} className="text-sm font-medium">
        Mint address
      </label>
      <div
        className={`surface flex flex-col gap-2 p-1.5 sm:flex-row sm:items-center sm:pl-4 ${error ? "shadow-[0_0_0_1px_var(--destructive)]" : ""}`}
      >
        <span aria-hidden="true" className="hidden font-mono text-[var(--brand)] sm:inline">
          ›
        </span>
        <input
          id={inputId}
          name="mint"
          value={value}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore="true"
          data-lpignore="true"
          placeholder="Mint, or a pump.fun link"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
            if (pending) setPending(false);
          }}
          className="h-12 min-w-0 flex-1 bg-transparent px-3 font-mono text-base text-foreground outline-none placeholder:text-muted-foreground sm:px-0"
        />
        <kbd className="hidden select-none rounded-md bg-muted px-2 py-1 font-mono text-[11px] tracking-[0.04em] text-muted-foreground uppercase sm:inline">
          Enter
        </kbd>
        <Button type="submit" disabled={pending} className="h-12 rounded-xl px-5">
          {pending ? "Checking" : "Check"}
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Base58 mint, or a link that contains one. Press Enter. Nothing is signed.
        </p>
      )}
    </form>
  );
}
