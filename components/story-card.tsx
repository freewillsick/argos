import type { TokenSnapshot } from "@/lib/types";

export function StoryCard({
  snapshot,
  embedded = false,
}: {
  snapshot: TokenSnapshot;
  embedded?: boolean;
}) {
  const description = snapshot.token.description?.trim();

  return (
    <section className={embedded ? "flex flex-col gap-3" : "flex flex-col gap-5"}>
      {embedded ? null : (
        <h2 className="text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em]">
          What’s the story?
        </h2>
      )}
      <div className="surface p-5">
        {description ? (
          <p className="max-w-prose text-pretty wrap-break-word">{description}</p>
        ) : (
          <p className="max-w-prose text-muted-foreground">
            The metadata has no description.
          </p>
        )}
        {snapshot.token.links.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            {snapshot.token.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm underline decoration-[0.09em] underline-offset-[0.2em] decoration-foreground/40 hover:decoration-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-5 rounded-sm bg-muted px-4 py-3">
          <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Todo
          </p>
          <p className="mt-1 max-w-prose text-sm text-pretty">
            The plain-words story traders ask for isn’t written yet. Next step
            is a Grok summary with X search: who is talking, what they claim,
            and whether that matches the wallets above. This card is only the
            token’s own metadata.
          </p>
        </div>
      </div>
    </section>
  );
}
