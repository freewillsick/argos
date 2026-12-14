import type { ReactNode } from "react";

export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter flex h-full min-h-0 flex-col">{children}</div>;
}
