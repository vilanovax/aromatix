import { Skeleton } from "@/components/ui/skeleton";

export default function CorrectionsLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری گزارش‌ها</span>
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-3 h-5 w-48" />
      <div className="mt-4 flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-20 rounded-control" />
        ))}
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-surface" />
        ))}
      </div>
    </div>
  );
}
