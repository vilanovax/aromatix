import { Skeleton } from "@/components/ui/skeleton";

export default function ShopPricesLoading() {
  return (
    <div className="mx-auto max-w-5xl" aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری قیمت‌ها</span>
      <Skeleton className="h-5 w-24" />
      <Skeleton className="mt-2 h-8 w-52" />
      <Skeleton className="mt-3 h-5 w-full max-w-xl" />
      <div className="mt-5 space-y-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-surface" />
        ))}
      </div>
    </div>
  );
}
