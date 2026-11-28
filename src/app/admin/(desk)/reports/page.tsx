import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogReportVisuals, UsageReportVisuals } from "@/app/admin/report-visuals";
import { Skeleton } from "@/components/ui/skeleton";
import { loadAdminCatalog } from "@/lib/admin/catalog-cache";
import { buildCatalogReport } from "@/lib/admin/catalog-report";
import { loadUsageEvents, usageFromEvents } from "@/lib/admin/usage-report";
import { guardSection } from "@/lib/auth/admin";
import { faNum } from "@/lib/format";

export const metadata: Metadata = { title: "گزارش · مدیریت سنتیا" };

type Search = { days?: string };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await guardSection("reports");
  const params = await searchParams;
  const days = params.days === "30" ? 30 : 7;
  const catalog = await loadAdminCatalog();
  const ready = catalog.store === "ready";
  const report = ready ? buildCatalogReport(catalog.perfumes) : null;

  return (
    <div>
      <h1 className="text-headline font-bold text-balance">گزارش</h1>
      <p className="mt-2 text-pretty text-body text-muted-foreground">
        {report
          ? `${faNum(report.total)} عطر. اول جاهایی که داده کم است، بعد ترکیب کاتالوگ، بعد استفادهٔ ${faNum(days)} روز.`
          : "اول کاتالوگ را منتشر کن تا گزارش ساخته شود."}
      </p>

      {report ? <CatalogReportVisuals report={report} /> : null}

      <section className="mt-10">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-base font-semibold">استفاده</h2>
          <div className="flex gap-2">
            <RangeLink days={7} current={days} />
            <RangeLink days={30} current={days} />
          </div>
        </div>
        {ready ? (
          <Suspense fallback={<UsageFallback />}>
            <UsageSection days={days} catalog={catalog} />
          </Suspense>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">بعد از انتشار کاتالوگ، رویدادهای استفاده اینجا می‌آید.</p>
        )}
      </section>
    </div>
  );
}

async function UsageSection({
  days,
  catalog,
}: {
  days: number;
  catalog: Extract<Awaited<ReturnType<typeof loadAdminCatalog>>, { store: "ready" }>;
}) {
  const events = await loadUsageEvents(days);
  if (!events) {
    return <p className="mt-3 text-sm text-muted-foreground">جدول رویداد هنوز آماده نیست.</p>;
  }
  const usage = usageFromEvents(days, events, catalog.perfumes, catalog.brands);
  return (
    <>
      <p className="mt-2 text-xs text-muted-foreground">{faNum(usage.total)} رویداد</p>
      {usage.total === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">در این بازه بازدیدی ثبت نشده. با گشتن در سایت، این بخش پر می‌شود.</p>
      ) : (
        <UsageReportVisuals usage={usage} />
      )}
    </>
  );
}

function UsageFallback() {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2" aria-busy="true">
      <span className="sr-only">در حال بارگذاری استفاده</span>
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-48 w-full rounded-surface" />
      ))}
    </div>
  );
}

function RangeLink({ days, current }: { days: number; current: number }) {
  const active = days === current;
  return (
    <Link
      href={days === 7 ? "/admin/reports" : "/admin/reports?days=30"}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "inline-flex h-9 items-center rounded-full bg-primary px-3 text-xs text-primary-foreground"
          : "inline-flex h-9 items-center rounded-full border border-border px-3 text-xs"
      }
    >
      {faNum(days)} روز
    </Link>
  );
}
