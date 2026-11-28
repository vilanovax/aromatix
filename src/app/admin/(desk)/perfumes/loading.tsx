import { Skeleton } from "@/components/ui/skeleton";

export default function PerfumesLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری عطرها</span>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="mt-3 h-5 w-full max-w-lg" />
        </div>
        <Skeleton className="h-11 w-28 shrink-0" />
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 w-full flex-1" />
        <Skeleton className="h-11 w-40" />
        <Skeleton className="h-11 w-36" />
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <li key={index}>
            <Skeleton className="h-36 w-full rounded-surface" />
          </li>
        ))}
      </ul>
    </div>
  );
}
