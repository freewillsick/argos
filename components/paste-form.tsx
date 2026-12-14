"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={inputId}
          name="mint"
          value={value}
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          placeholder="Mint, or a pump.fun link"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
            if (pending) setPending(false);
          }}
          className="h-14 px-4 text-base pointer-fine:text-base"
        />
        <Button type="submit" disabled={pending} className="h-14 px-6 sm:w-auto">
          {pending ? "Checking" : "Check this mint"}
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Base58 mint, or a link that contains one. Read-only. Nothing is signed.
        </p>
      )}
    </form>
  );
}
