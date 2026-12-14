import { Skeleton } from "@/components/ui/skeleton";

export function TokenSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-56" />
        </div>
        <Skeleton className="h-7 w-16 rounded-full" />
      </div>
      <div className="hidden gap-2 border-b border-border px-4 py-2 md:flex">
        <Skeleton className="h-8 w-64 rounded-full" />
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="flex flex-col gap-4 p-4">
          <Skeleton className="h-14 w-full max-w-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <div className="hidden flex-col gap-3 border-l border-border p-4 lg:flex">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
