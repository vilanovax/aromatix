import type { Metadata } from "next";
import { BrandIndex } from "@/app/admin/brand-index";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { loadBrandDesk } from "@/lib/admin/brand-desk";
import { guardSection } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "برندها · مدیریت سنتیا" };

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string; hide?: string }>;
}) {
  await guardSection("brands");
  const params = await searchParams;
  const desk = await loadBrandDesk(params);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-headline font-bold">برندها</h1>
          {desk.ready ? null : <p className="mt-1 text-label text-muted-foreground">هنوز چیزی منتشر نشده</p>}
        </div>
        {desk.ready ? (
          <Button href="/admin/brands/new" size="md" className="shrink-0">
            برند جدید
          </Button>
        ) : null}
      </div>

      {desk.ready ? (
        <BrandIndex
          rows={desk.rows}
          pins={desk.pins}
          total={desk.total}
          activeCount={desk.activeCount}
          filteredCount={desk.filteredCount}
          page={desk.page}
          pages={desk.pages}
          sort={desk.sort}
          query={desk.query}
          hideInactive={desk.hideInactive}
        />
      ) : (
        <EmptyState
          className="mt-6"
          title="کاتالوگ هنوز باز نیست"
          description="از نمای کلی کاتالوگ اولیه را منتشر کن تا برندها اینجا باز شوند."
          action={
            <Button href="/admin" variant="outline">
              نمای کلی
            </Button>
          }
        />
      )}
    </div>
  );
}
