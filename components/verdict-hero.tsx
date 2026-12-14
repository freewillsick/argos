import type { RiskLevel, Verdict } from "@/lib/analysis/verdict";

const levelText: Record<RiskLevel, string> = {
  red: "text-[var(--tone-rugged-fg)]",
  amber: "text-[var(--tone-bundled-fg)]",
  green: "text-[var(--tone-clean-fg)]",
};

const levelBar: Record<RiskLevel, string> = {
  red: "bg-[var(--tone-rugged-fg)]",
  amber: "bg-[var(--tone-bundled-fg)]",
  green: "bg-[var(--tone-clean-fg)]",
};

const reasonMark: Record<Verdict["reasons"][number]["tone"], string> = {
  bad: "text-[var(--tone-rugged-fg)]",
  warn: "text-[var(--tone-bundled-fg)]",
  good: "text-[var(--tone-clean-fg)]",
  neutral: "text-muted-foreground",
};

export function VerdictHero({ verdict }: { verdict: Verdict }) {
  return (
    <section aria-label="Verdict" className="mt-5 mb-1">
      <div className="flex items-start justify-between gap-4">
        <h2
          className={`max-w-[40rem] text-[1.65rem] leading-[1.05] font-medium tracking-[-0.03em] sm:text-[2.15rem] ${levelText[verdict.level]}`}
        >
          {verdict.headline}
        </h2>
        <p className="shrink-0 text-right">
          <span
            className={`block font-mono text-[1.65rem] leading-none font-medium tabular-nums sm:text-[2rem] ${levelText[verdict.level]}`}
          >
            {verdict.score}
          </span>
          <span className="text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
            Risk
          </span>
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={`h-full rounded-full ${levelBar[verdict.level]}`}
          style={{ width: `${verdict.score}%` }}
        />
      </div>
      <ul className="mt-3 flex flex-col gap-1">
        {verdict.reasons.map((reason) => (
          <li key={reason.text} className="flex items-baseline gap-2 text-sm">
            <span className={reasonMark[reason.tone]} aria-hidden="true">
              ●
            </span>
            <span>{reason.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Not financial advice.</p>
    </section>
  );
}
