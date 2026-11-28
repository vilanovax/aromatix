import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublishCatalogButton } from "@/app/admin/publish-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { IssueKind } from "@/lib/admin/health";
import { loadOverviewDesk, loadOverviewQueue, loadOverviewStats, type OverviewQueue as QueueView } from "@/lib/admin/overview";
import { guardSection } from "@/lib/auth/admin";
import { cn, fa } from "@/lib/utils";

const KIND_HINT: Record<IssueKind, string> = {
  image: "عکسی برای این عطرها ثبت نشده.",
  longevity: "ماندگاری این عطرها خالی است.",
  sillage: "پخش بوی این عطرها خالی است.",
  confidence: "اطمینان این عطرها زیر ۷۵٪ است.",
  similar: "مشابه این عطرها در کاتالوگ نیست.",
  price: "نه قیمت فروشگاه دارند، نه بازه.",
  stock: "موجودی فروشگاه این عطرها تأیید نشده.",
  out: "این عطرها در فروشگاه ناموجودند.",
  stale: "قیمت این عطرها بیش از سه هفته است.",
};

export const metadata: Metadata = { title: "نمای کلی · مدیریت سنتیا" };

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; page?: string; cols?: string }>;
}) {
  await guardSection("overview");
  const params = await searchParams;

  return (
    <div>
      <h1 className="text-headline font-bold text-balance">نمای کلی</h1>
      <Suspense fallback={<Skeleton className="mt-2 h-5 w-full max-w-xl" />}>
        <OverviewIntro />
      </Suspense>

      <Suspense
        fallback={
          <ul className="mt-6 flex flex-wrap gap-2" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <li key={index}>
                <Skeleton className="h-11 w-28 rounded-full" />
              </li>
            ))}
          </ul>
        }
      >
        <OverviewChips />
      </Suspense>

      <Suspense
        fallback={
          <section className="mt-8" aria-busy="true">
            <Skeleton className="h-6 w-24" />
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-surface" />
              ))}
            </div>
          </section>
        }
      >
        <OverviewQueueSection params={params} />
      </Suspense>
    </div>
  );
}

async function OverviewIntro() {
  const desk = await loadOverviewDesk();
  const ready = desk.store === "ready";
  const openPerfumes = ready ? desk.openPerfumes : 0;

  return (
    <>
      <p className="mt-2 max-w-xl text-pretty text-body text-muted-foreground">
        {ready && openPerfumes > 0
          ? `${fa(openPerfumes)} عطر دست‌کم یک مورد باز دارد. یک دسته را انتخاب کن.`
          : ready
            ? "مورد بازی در کاتالوگ نیست."
            : "اول کاتالوگ را منتشر کن تا صف بررسی و عددها از پایگاه بیایند."}
      </p>

      {desk.store === "offline" ? (
        <Alert className="mt-6" variant="warning" title="پایگاه هنوز جدول کاتالوگ را ندارد">
          مهاجرت را اجرا کن، بعد این صفحه را تازه کن.
        </Alert>
      ) : null}

      {desk.store === "empty" ? (
        <Card className="mt-6 p-5">
          <p className="text-base font-semibold">کاتالوگ هنوز منتشر نشده</p>
          <p className="mt-2 text-pretty text-label text-muted-foreground">
            سایت الان همان نمونهٔ داخل کد را نشان می‌دهد. با انتشار، همان عطرها وارد پایگاه می‌شوند و از اینجا قابل ویرایش‌اند.
          </p>
          <PublishCatalogButton />
        </Card>
      ) : null}
    </>
  );
}

async function OverviewChips() {
  const [desk, stats] = await Promise.all([loadOverviewDesk(), loadOverviewStats()]);
  const ready = desk.store === "ready";
  const openPerfumes = ready ? desk.openPerfumes : 0;
  const perfumeCount = ready ? desk.perfumeCount : 0;

  return (
    <ul className="mt-6 flex flex-wrap justify-start gap-2" aria-label="عددهای کاتالوگ">
      <CountChip href={ready ? "/admin/perfumes" : undefined} value={ready ? fa(perfumeCount) : "—"} label="عطر" />
      <CountChip href={ready ? "#queue" : undefined} value={ready ? fa(openPerfumes) : "—"} label="عطر ناقص" />
      <CountChip href="/admin/users" value={stats ? fa(stats.users) : "—"} label="کاربر" hint={stats ? `${fa(stats.weekUsers)} این هفته` : undefined} />
      <CountChip value={stats ? fa(stats.sessions) : "—"} label="نشست" hint={stats ? `${fa(stats.failedLogins)} ورود ناموفق` : undefined} />
    </ul>
  );
}

async function OverviewQueueSection({ params }: { params: { kind?: string; page?: string; cols?: string } }) {
  const desk = await loadOverviewDesk();

  return (
    <section id="queue" className="mt-8 scroll-mt-8">
      <h2 className="text-base font-semibold">صف بررسی</h2>
      {desk.store !== "ready" ? (
        <p className="mt-2 text-pretty text-label text-muted-foreground">بعد از انتشار کاتالوگ، شکاف عکس، ماندگاری و قیمت اینجا می‌آید.</p>
      ) : desk.kinds.length === 0 ? (
        <EmptyState className="mt-3" title="مورد بازی نیست" description="کاتالوگ از این نظر کامل است." />
      ) : (
        <QueueBody params={params} />
      )}
    </section>
  );
}

async function QueueBody({ params }: { params: { kind?: string; page?: string; cols?: string } }) {
  const queue = await loadOverviewQueue(params.kind, params.page, params.cols);
  if (!queue || queue.kinds.length === 0) {
    return <EmptyState className="mt-3" title="مورد بازی نیست" description="کاتالوگ از این نظر کامل است." />;
  }

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="دسته‌های صف">
        {queue.kinds.map((kind) => (
          <li key={kind.id}>
            <Link
              href={queueHref(kind.id, 1, queue.cols)}
              aria-current={kind.id === queue.kind ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-label font-medium",
                kind.id === queue.kind ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent",
              )}
            >
              {kind.label}
              <span className="tabular-nums">{fa(kind.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-pretty text-label text-muted-foreground">{KIND_HINT[queue.kind]}</p>
      <QueueBar queue={queue} />
      <ul className={cn("mt-3 grid gap-2", queue.cols === 2 ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-3")}>
        {queue.rows.map((row) => (
          <li key={row.slug} className="min-w-0">
            <Link
              href={row.href}
              className="block h-full rounded-surface border border-border bg-card px-3 py-3 outline-offset-2 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="block truncate text-body font-semibold">{row.nameFa}</span>
              <span className="mt-1 block truncate text-label text-muted-foreground">{row.brand}</span>
              {row.detail ? <bdi className="mt-1 block truncate text-label text-muted-foreground">{row.detail}</bdi> : null}
            </Link>
          </li>
        ))}
      </ul>
      <QueueBar queue={queue} />
    </>
  );
}

function CountChip({ href, value, label, hint }: { href?: string; value: string; label: string; hint?: string }) {
  const className =
    "inline-flex min-h-11 items-center gap-2 rounded-full border border-input bg-card px-4 text-body font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring";
  const body = (
    <>
      <span className="tabular-nums">{value}</span>
      <span>{label}</span>
      {hint ? <span className="text-label font-normal text-muted-foreground">{hint}</span> : null}
    </>
  );
  return <li>{href ? <Link href={href} className={className}>{body}</Link> : <span className={className}>{body}</span>}</li>;
}

function QueueBar({ queue }: { queue: QueueView }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-2" role="group" aria-label="مدل نمایش">
        {([2, 3] as const).map((cols) => (
          <Link
            key={cols}
            href={queueHref(queue.kind, 1, cols)}
            aria-current={queue.cols === cols ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-control px-3 text-label font-medium",
              queue.cols === cols ? "bg-primary text-primary-foreground" : "border border-input bg-card hover:bg-accent",
            )}
          >
            {cols === 2 ? "دو ستونه" : "سه ستونه"}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-label text-muted-foreground">
          {fa(queue.from)} تا {fa(queue.to)} از {fa(queue.total)}
        </p>
        {queue.page > 1 ? (
          <Button href={queueHref(queue.kind, queue.page - 1, queue.cols)} variant="outline" size="md">
            قبلی
          </Button>
        ) : null}
        {queue.page < queue.pages ? (
          <Button href={queueHref(queue.kind, queue.page + 1, queue.cols)} variant="outline" size="md">
            بعدی
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function queueHref(kind: IssueKind, page: number, cols: 2 | 3) {
  const query = new URLSearchParams();
  query.set("kind", kind);
  if (cols === 2) query.set("cols", "2");
  if (page > 1) query.set("page", String(page));
  return `/admin?${query.toString()}#queue`;
}
