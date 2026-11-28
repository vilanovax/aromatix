import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری گزارش</span>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="mt-3 h-5 w-full max-w-lg" />
      <Skeleton className="mt-6 h-56 w-full rounded-surface" />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-48 w-full rounded-surface" />
        ))}
      </div>
    </div>
  );
}
