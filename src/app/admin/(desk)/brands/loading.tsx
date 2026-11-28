import { Skeleton } from "@/components/ui/skeleton";

export default function BrandsLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری برندها</span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-11 w-28" />
      </div>
      <Skeleton className="mt-5 h-11 w-full" />
      <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <li key={index}>
            <Skeleton className="h-28 w-full rounded-surface" />
          </li>
        ))}
      </ul>
    </div>
  );
}
