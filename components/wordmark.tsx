import Link from "next/link";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center gap-2 text-foreground"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5"
      >
        <circle
          cx="12"
          cy="12"
          r="8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <circle cx="12" cy="12" r="2.4" fill="var(--brand)" />
      </svg>
      <span className="text-[15px] font-medium tracking-[-0.01em]">Argos</span>
    </Link>
  );
}
