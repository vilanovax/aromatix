import { Skeleton } from "@/components/ui/skeleton";

export default function UsersLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری کاربران</span>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="mt-3 h-5 w-64" />
      <Skeleton className="mt-5 h-11 w-full" />
      <div className="mt-3 overflow-hidden rounded-surface border border-border">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="border-b border-border px-3.5 py-3 last:border-b-0">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-2 h-4 w-56" />
          </div>
        ))}
      </div>
    </div>
  );
}
