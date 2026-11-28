import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDeskLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری</span>
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-3 h-5 w-full max-w-md" />
      <ul className="mt-6 flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <li key={index}>
            <Skeleton className="h-11 w-24 rounded-full" />
          </li>
        ))}
      </ul>
      <div className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-surface" />
        ))}
      </div>
    </div>
  );
}
