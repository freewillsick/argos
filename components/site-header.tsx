import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";

export function SiteHeader() {
  return (
    <header className="flex h-14 items-center justify-between">
      <Wordmark />
      <ThemeToggle />
    </header>
  );
}
