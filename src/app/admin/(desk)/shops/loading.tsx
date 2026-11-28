import { Skeleton } from "@/components/ui/skeleton";

export default function ShopsLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری فروشگاه‌ها</span>
      <Skeleton className="h-8 w-36" />
      <Skeleton className="mt-3 h-5 w-full max-w-lg" />
      <Skeleton className="mt-5 h-11 w-full" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-surface" />
        ))}
      </div>
    </div>
  );
}
