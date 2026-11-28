import type { Metadata } from "next";
import { ShopIndex } from "@/app/admin/shop-index";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { loadShopList } from "@/lib/admin/shop-list";
import { faNum } from "@/lib/format";
import { guardSection } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "فروشگاه‌ها · مدیریت سنتیا" };

export default async function ShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await guardSection("shops");
  const params = await searchParams;
  const desk = await loadShopList(params);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-headline font-bold text-balance">فروشگاه‌ها</h1>
          <p className="mt-2 text-pretty text-body text-muted-foreground">
            {desk.ready
              ? `${faNum(desk.total)} فروشگاه، ${faNum(desk.activeCount)} فعال. قیمت و موجودی مال فروشگاه است، نه فرم عطر.`
              : "هنوز چیزی منتشر نشده"}
          </p>
        </div>
        {desk.ready ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button href="/admin/shops/ingest" variant="outline" size="md">
              اینجست و کلید
            </Button>
            <Button href="/admin/shops/prices" variant="outline" size="md">
              به‌روزرسانی قیمت
            </Button>
            <Button href="/admin/shops/new" size="md">
              فروشگاه جدید
            </Button>
          </div>
        ) : null}
      </div>

      {desk.ready ? (
        <ShopIndex
          rows={desk.rows}
          query={desk.query}
          page={desk.page}
          pages={desk.pages}
          filteredCount={desk.filteredCount}
        />
      ) : (
        <EmptyState
          className="mt-6"
          title="کاتالوگ هنوز باز نیست"
          description="از نمای کلی کاتالوگ اولیه را منتشر کن تا فروشگاه‌ها اینجا باز شوند."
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
