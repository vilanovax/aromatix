"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { setShopActive } from "@/app/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Switch } from "@/components/ui/switch";
import { cn, faNum } from "@/lib/format";

export type ShopRow = {
  slug: string;
  nameFa: string;
  nameEn: string;
  city: string;
  website: string;
  active: boolean;
  offerCount: number;
};

export function ShopIndex({
  rows,
  query = "",
  page = 1,
  pages = 1,
  filteredCount,
}: {
  rows: ShopRow[];
  query?: string;
  page?: number;
  pages?: number;
  filteredCount: number;
}) {
  const router = useRouter();
  const [navPending, startTransition] = useTransition();
  const [draftQuery, setDraftQuery] = useState(query);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (navPending) return;
    setDraftQuery(query);
  }, [query, navPending]);

  useEffect(() => {
    if (draftQuery === query) return;
    const handle = window.setTimeout(() => {
      navigate({ q: draftQuery, page: 1 });
    }, 250);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQuery, query]);

  function navigate(next: { q?: string; page?: number }) {
    const params = new URLSearchParams();
    const nextQuery = next.q ?? draftQuery;
    const nextPage = next.page ?? page;
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextPage > 1) params.set("page", String(nextPage));
    const href = params.size > 0 ? `/admin/shops?${params.toString()}` : "/admin/shops";
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  async function toggle(row: ShopRow) {
    const next = !row.active;
    if (!next && !window.confirm("این فروشگاه از قیمت‌های عمومی کنار می‌رود. قیمت‌هایش در مدیریت می‌مانند.")) return;
    setPending(row.slug);
    setError(null);
    const result = await setShopActive({ slug: row.slug, active: next });
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className={cn("mt-5", navPending && "opacity-80")}>
      <SearchInput value={draftQuery} onChange={setDraftQuery} placeholder="نام یا شهر" aria-label="جستجو در فروشگاه‌ها" />
      {query.trim() ? <p className="mt-2 text-label text-muted-foreground">{faNum(filteredCount)} نتیجه</p> : null}
      {error ? (
        <Alert variant="destructive" className="mt-3">
          {error}
        </Alert>
      ) : null}
      {filteredCount === 0 ? (
        <EmptyState className="mt-4" title="با این عبارت فروشگاهی نیست" />
      ) : (
        <ul className="mt-3 grid gap-2">
          {rows.map((row) => (
            <li key={row.slug} className="flex items-stretch gap-2 rounded-surface border border-border bg-card">
              <Link href={`/admin/shops/${row.slug}`} className="min-w-0 flex-1 px-3.5 py-3 hover:bg-accent">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-body font-medium">{row.nameFa}</span>
                  <span className="truncate text-label text-muted-foreground">{row.nameEn}</span>
                </span>
                <span className="mt-1 block text-label text-muted-foreground">
                  {faNum(row.offerCount)} قیمت
                  {row.city ? ` · ${row.city}` : ""}
                </span>
                {row.website ? (
                  <span dir="ltr" className="mt-1 block truncate text-start text-label text-muted-foreground">
                    {row.website.replace(/^https:\/\//, "")}
                  </span>
                ) : (
                  <span className="mt-1 block text-label text-muted-foreground">وب‌سایتی نوشته نشده</span>
                )}
              </Link>
              <div className="flex items-center pe-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{pending === row.slug ? "…" : row.active ? "فعال" : "غیرفعال"}</span>
                  <Switch
                    checked={row.active}
                    disabled={pending === row.slug}
                    aria-label={row.active ? "فعال" : "غیرفعال"}
                    onCheckedChange={(next) => {
                      if (next === row.active) return;
                      void toggle(row);
                    }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-label text-muted-foreground">
            صفحه {faNum(page)} از {faNum(pages)}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Button type="button" variant="outline" size="md" onClick={() => navigate({ page: page - 1 })}>
                قبلی
              </Button>
            ) : null}
            {page < pages ? (
              <Button type="button" variant="outline" size="md" onClick={() => navigate({ page: page + 1 })}>
                بعدی
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
