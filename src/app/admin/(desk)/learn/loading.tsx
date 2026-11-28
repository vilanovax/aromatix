import { Skeleton } from "@/components/ui/skeleton";

export default function LearnLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری دانستنی‌ها</span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-11 w-28" />
      </div>
      <Skeleton className="mt-5 h-11 w-full" />
      <div className="mt-3 overflow-hidden rounded-surface border border-border">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="border-b border-border px-3.5 py-3 last:border-b-0">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-2 h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
