import type { Metadata } from "next";
import { PerfumeIndex } from "@/app/admin/perfume-index";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { loadPerfumeDesk } from "@/lib/admin/perfume-desk";
import { faNum } from "@/lib/format";
import { guardSection } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "عطرها · مدیریت سنتیا" };

export default async function PerfumesPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; q?: string; open?: string; sort?: string; page?: string }>;
}) {
  await guardSection("perfumes");
  const params = await searchParams;
  const desk = await loadPerfumeDesk(params);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-headline font-bold text-balance">عطرها</h1>
          <p className="mt-2 text-pretty text-body text-muted-foreground">
            {desk.ready
              ? desk.issueCount > 0
                ? `${faNum(desk.perfumeCount)} عطر منتشرشده، ${faNum(desk.openPerfumes)} تا با ${faNum(desk.issueCount)} مورد باز. نام، فرم را باز می‌کند؛ برچسب، همان بخش را.`
                : `${faNum(desk.perfumeCount)} عطر منتشرشده. مورد بازی نیست.`
              : "هنوز چیزی منتشر نشده"}
          </p>
        </div>
        {desk.ready ? (
          <Button href="/admin/perfumes/new" size="md" className="shrink-0">
            عطر جدید
          </Button>
        ) : null}
      </div>

      {desk.ready ? (
        <PerfumeIndex
          rows={desk.rows}
          brands={desk.brands}
          brand={desk.brand}
          query={desk.query}
          sort={desk.sort}
          openOnly={desk.openOnly}
          page={desk.page}
          pages={desk.pages}
          filteredCount={desk.filteredCount}
          perfumeCount={desk.perfumeCount}
          openCount={desk.openPerfumes}
        />
      ) : (
        <EmptyState
          className="mt-6"
          title="کاتالوگ هنوز باز نیست"
          description="از نمای کلی کاتالوگ اولیه را منتشر کن تا ویرایش اینجا باز شود."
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
