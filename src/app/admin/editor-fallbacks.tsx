import { Skeleton } from "@/components/ui/skeleton";

export function FormEditorFallback() {
  return (
    <div className="space-y-4" aria-busy="true">
      <span className="sr-only">در حال بارگذاری فرم</span>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-64 w-full rounded-surface" />
      <Skeleton className="h-48 w-full rounded-surface" />
    </div>
  );
}

export function SettingsFallback() {
  return (
    <div className="mt-6 space-y-4" aria-busy="true">
      <span className="sr-only">در حال بارگذاری تنظیمات</span>
      <Skeleton className="h-40 w-full rounded-surface" />
      <Skeleton className="h-40 w-full rounded-surface" />
      <Skeleton className="h-56 w-full rounded-surface" />
    </div>
  );
}
