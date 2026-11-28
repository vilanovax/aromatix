"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import type { CatalogReport, GapRow } from "@/lib/admin/catalog-report";
import type { UsageReport, UsageRow } from "@/lib/admin/usage-report";
import { faNum, millionToman } from "@/lib/format";

const CountBars = dynamic(() => import("@/app/admin/report-charts").then((module) => module.CountBars), {
  loading: () => <Skeleton className="h-40 w-full" />,
});
const ShareDonut = dynamic(() => import("@/app/admin/report-charts").then((module) => module.ShareDonut), {
  loading: () => <Skeleton className="mx-auto size-48 rounded-full" />,
});
const CoverageRings = dynamic(() => import("@/app/admin/report-charts").then((module) => module.CoverageRings), {
  loading: () => <Skeleton className="mx-auto size-52 rounded-full" />,
});

export function CatalogReportVisuals({ report }: { report: CatalogReport }) {
  const coverage = [
    { label: "عکس", percent: report.coverage.image, gaps: report.gaps.image },
    { label: "موجودی تأییدشده", percent: report.coverage.stock, gaps: report.gaps.stock },
    { label: "قیمت تازه", percent: report.coverage.fresh, gaps: report.gaps.fresh },
    { label: "اطمینان کافی", percent: report.coverage.confidence, gaps: report.gaps.confidence },
  ];

  return (
    <>
      <section className="mt-6 rounded-surface border border-border bg-card p-4">
        <h2 className="text-base font-semibold">پوشش داده</h2>
        <div className="mt-3 grid items-center gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <CoverageRings rows={coverage.map(({ label, percent }) => ({ label, percent }))} />
          <ul className="divide-y divide-border">
            {coverage.map((item) => (
              <Coverage key={item.label} label={item.label} percent={item.percent} gaps={item.gaps} />
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="برندها">
          <CountBars title="تعداد عطر هر برند" rows={report.brands} valueLabel="عطر" />
        </Panel>
        <Panel title="آکوردهای پرتکرار">
          <CountBars title="آکوردهای پرتکرار" rows={report.accords} valueLabel="عطر" />
          <p className="mt-3 text-pretty text-xs text-muted-foreground">
            {report.rareAccords.length === 0
              ? "آکورد تک‌عطر نیست."
              : `فقط روی یک عطر: ${report.rareAccords.map((row) => row.label).join("، ")}`}
          </p>
        </Panel>
        <Panel title="فصل و موقعیت">
          <p className="mb-2 text-xs text-muted-foreground">فصل</p>
          <CountBars title="فصل‌ها" rows={report.seasons} valueLabel="عطر" />
          <p className="mb-2 mt-4 text-xs text-muted-foreground">موقعیت</p>
          <CountBars title="موقعیت‌ها" rows={report.occasions} valueLabel="عطر" />
        </Panel>
        <Panel title="بازار">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs text-muted-foreground">جنسیت</p>
              <ShareDonut title="جنسیت بازار" rows={report.genders} centerLabel="عطر" />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted-foreground">غلظت</p>
              <ShareDonut title="غلظت" rows={report.concentrations} centerLabel="عطر" />
            </div>
          </div>
        </Panel>
        <Panel title="قیمت" className="lg:col-span-2">
          {report.price ? (
            <>
              <p className="text-pretty text-sm">
                از {millionToman(report.price.min)} تا {millionToman(report.price.max)}، میانه {millionToman(report.price.median)}.
              </p>
              <p className="mb-2 mt-4 text-xs text-muted-foreground">چند عطر در این سقف جا می‌شود</p>
              <CountBars
                title="سقف قیمت"
                rows={report.budgets.map((budget) => ({ label: budget.label, count: budget.count }))}
                valueLabel="عطر"
                orientation="vertical"
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">قیمتی ثبت نشده.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

export function UsageReportVisuals({ usage }: { usage: UsageReport }) {
  const panels: { title: string; body: React.ReactNode }[] = [];
  if (usage.demand.length > 0) {
    panels.push({
      title: "شکاف تقاضا",
      body: (
        <ul className="space-y-2">
          {usage.demand.map((row) => (
            <li key={row.slug} className="flex items-baseline justify-between gap-3">
              <Link href="/admin/shops" className="text-sm font-medium hover:underline">
                {row.nameFa}
              </Link>
              <span className="text-xs text-destructive">{row.gap}</span>
            </li>
          ))}
        </ul>
      ),
    });
  }
  pushBars(panels, "پیشنهادِ باز نشده", usage.unseen, "پیشنهاد");
  pushBars(panels, "عطرهای پربازدید", usage.perfumes, "بازدید");
  pushBars(panels, "برندهای پربازدید", usage.brands, "بازدید");
  pushBars(panels, "بخش‌ها", usage.sections, "بازدید");
  if (panels.length === 0) return null;
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {panels.map((panel) => (
        <Panel key={panel.title} title={panel.title}>
          {panel.body}
        </Panel>
      ))}
    </div>
  );
}

function Panel({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-surface border border-border bg-card p-4${className ? ` ${className}` : ""}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Coverage({ label, percent, gaps }: { label: string; percent: number; gaps: GapRow[] }) {
  const shown = gaps.slice(0, 4);
  return (
    <li className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
      <p className="text-sm">
        {label}
        <span className={percent < 100 ? "ms-2 font-medium text-destructive tabular-nums" : "ms-2 text-muted-foreground tabular-nums"}>
          {faNum(percent)}٪
        </span>
      </p>
      {shown.length > 0 ? (
        <p className="text-pretty text-xs text-muted-foreground">
          {shown.map((gap, index) => (
            <span key={gap.slug}>
              {index > 0 ? "، " : ""}
              <Link href={gap.href} className="text-foreground hover:underline">
                {gap.nameFa}
              </Link>
            </span>
          ))}
          {gaps.length > shown.length ? ` و ${faNum(gaps.length - shown.length)} تای دیگر` : ""}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">کمبودی نیست.</p>
      )}
    </li>
  );
}

function pushBars(panels: { title: string; body: React.ReactNode }[], title: string, rows: UsageRow[], valueLabel: string) {
  if (rows.length === 0) return;
  panels.push({
    title,
    body: <CountBars title={title} rows={rows.map((row) => ({ label: row.label, count: row.count, href: row.href }))} valueLabel={valueLabel} />,
  });
}
