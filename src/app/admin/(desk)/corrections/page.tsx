import type { Metadata } from "next";
import Link from "next/link";
import { CorrectionDesk, type CorrectionRow } from "@/app/admin/correction-desk";
import { Button } from "@/components/ui/button";
import { formatCheckedOn } from "@/lib/admin/health";
import { guardSection } from "@/lib/auth/admin";
import { faNum } from "@/lib/format";
import { reportStatusLabel, type ReportStatusId } from "@/lib/reports";
import { db } from "@/prisma/db";

export const metadata: Metadata = { title: "گزارش‌های عطر · مدیریت سنتیا" };

const PAGE_SIZE = 40;

const FILTERS: Array<{ id: ReportStatusId | "all"; label: string }> = [
  { id: "open", label: "باز" },
  { id: "fixed", label: "اصلاح‌شده" },
  { id: "dismissed", label: "ردشده" },
  { id: "all", label: "همه" },
];

export default async function CorrectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await guardSection("corrections");
  const params = await searchParams;
  const status = params.status === "fixed" || params.status === "dismissed" || params.status === "all" ? params.status : "open";
  const desk = await loadReports(status, params.page);

  return (
    <div>
      <h1 className="text-headline font-bold">گزارش‌های عطر</h1>
      <p className="mt-2 text-body text-muted-foreground">
        {status === "all"
          ? `${faNum(desk.total)} گزارش`
          : `${faNum(desk.total)} گزارش ${reportStatusLabel(status)}`}
        {desk.pages > 1 ? ` · صفحه ${faNum(desk.page)} از ${faNum(desk.pages)}` : ""}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.id}
            href={filter.id === "open" ? "/admin/corrections" : `/admin/corrections?status=${filter.id}`}
            aria-current={status === filter.id ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-control border border-border px-3 text-body font-medium aria-[current=page]:bg-secondary"
          >
            {filter.label}
          </Link>
        ))}
      </div>
      <CorrectionDesk rows={desk.rows} />
      {desk.pages > 1 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {desk.page > 1 ? (
            <Button href={correctionsHref(status, desk.page - 1)} variant="outline" size="md">
              قبلی
            </Button>
          ) : null}
          {desk.page < desk.pages ? (
            <Button href={correctionsHref(status, desk.page + 1)} variant="outline" size="md">
              بعدی
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

async function loadReports(status: ReportStatusId | "all", pageRaw: string | undefined) {
  const base =
    status === "all"
      ? db.orm.aroma.CatalogReport
      : db.orm.aroma.CatalogReport.where((row) => row.status.eq(status));

  const counted = await base.aggregate((aggregate) => ({ total: aggregate.count() }));
  const total = counted.total;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const parsed = Number(pageRaw);
  const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
  const offset = (page - 1) * PAGE_SIZE;

  const reports = await base
    .orderBy((row) => row.createdAt.desc())
    .offset(offset)
    .limit(PAGE_SIZE)
    .select("id", "perfumeSlug", "topic", "body", "status", "userId", "createdAt", "adminNote")
    .all();

  const slugs = [...new Set(reports.map((report) => report.perfumeSlug))];
  const userIds = [...new Set(reports.map((report) => report.userId).filter((id): id is number => id != null))];
  const [perfumes, users] = await Promise.all([
    slugs.length === 0 ? [] : db.orm.aroma.CatalogPerfume.where((row) => row.slug.in(slugs)).select("slug", "nameFa").all(),
    userIds.length === 0 ? [] : db.orm.aroma.User.where((row) => row.id.in(userIds)).select("id", "name").all(),
  ]);
  const names = new Map(perfumes.map((perfume) => [perfume.slug, perfume.nameFa]));
  const reporters = new Map(users.map((user) => [user.id, user.name]));

  const rows: CorrectionRow[] = reports.map((report) => ({
    id: report.id,
    perfumeSlug: report.perfumeSlug,
    perfumeName: names.get(report.perfumeSlug) ?? report.perfumeSlug,
    topic: report.topic,
    body: report.body,
    status: report.status,
    reporter: report.userId == null ? "مهمان" : (reporters.get(report.userId) ?? "کاربر"),
    createdLabel: formatWhen(report.createdAt),
    adminNote: report.adminNote,
  }));

  return { rows, total, page, pages };
}

function correctionsHref(status: ReportStatusId | "all", page: number) {
  const params = new URLSearchParams();
  if (status !== "open") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/corrections?${query}` : "/admin/corrections";
}

function formatWhen(value: string) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return "تاریخ نامشخص";
  return formatCheckedOn(new Date(time));
}
