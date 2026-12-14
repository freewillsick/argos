import type { VerdictTone } from "@/lib/analysis/verdict";

const toneClass: Record<VerdictTone, string> = {
  clean: "bg-[var(--tone-clean-bg)] text-[var(--tone-clean-fg)]",
  bundled: "bg-[var(--tone-bundled-bg)] text-[var(--tone-bundled-fg)]",
  rugged: "bg-[var(--tone-rugged-bg)] text-[var(--tone-rugged-fg)]",
  watch: "bg-[var(--tone-watch-bg)] text-[var(--tone-watch-fg)]",
};

const toneLabel: Record<VerdictTone, string> = {
  clean: "Clean",
  bundled: "Bundled",
  rugged: "Rugged",
  watch: "Watch",
};

export function VerdictBadge({ tone }: { tone: VerdictTone }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full px-2 text-[10px] font-medium tracking-[0.06em] uppercase ring-1 ring-current/15 ${toneClass[tone]}`}
    >
      {toneLabel[tone]}
    </span>
  );
}
