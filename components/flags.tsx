import { Badge } from "@/components/ui/badge";
import type { Flag } from "@/lib/analysis/verdict";

const toneClass: Record<Flag["tone"], string> = {
  bad: "bg-[var(--danger-tint)] text-destructive",
  warn: "bg-[var(--warn-tint)] text-[var(--warn)]",
  good: "bg-muted text-foreground",
  neutral: "bg-muted text-muted-foreground",
};

export function Flags({ flags }: { flags: Flag[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {flags.map((flag) => (
        <li key={flag.id}>
          <Badge className={`ring-1 ring-current/10 ${toneClass[flag.tone]}`}>{flag.label}</Badge>
        </li>
      ))}
    </ul>
  );
}
