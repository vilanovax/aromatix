"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AccordMark } from "@/components/AccordMark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PerfumeSort } from "@/lib/admin/perfume-desk";
import { cn, faNum } from "@/lib/format";
import type { Accord } from "@/lib/types";

const VIEW_KEY = "aroma-admin-perfume-view";

const VIEWS = [
  { id: "grid", label: "گرید" },
  { id: "simple", label: "ساده" },
  { id: "expanded", label: "گسترده" },
] as const;

const SORTS = [
  { id: "name", label: "نام" },
  { id: "brand", label: "برند" },
  { id: "price-desc", label: "گران‌تر" },
  { id: "price-asc", label: "ارزان‌تر" },
  { id: "issues", label: "موارد باز" },
] as const;

type View = (typeof VIEWS)[number]["id"];

export type PerfumeIssue = {
  label: string;
  part: string;
};

export type PerfumeRow = {
  slug: string;
  nameFa: string;
  nameEn: string;
  brand: string;
  price: number | null;
  priceLabel: string | null;
  issues: PerfumeIssue[];
  accords: Accord[];
};

export type PerfumeBrand = {
  slug: string;
  nameFa: string;
};

export function PerfumeIndex({
  rows,
  brands,
  brand = "",
  query = "",
  sort = "name",
  openOnly = false,
  page = 1,
  pages = 1,
  filteredCount,
  perfumeCount,
  openCount,
}: {
  rows: PerfumeRow[];
  brands: PerfumeBrand[];
  brand?: string;
  query?: string;
  sort?: PerfumeSort;
  openOnly?: boolean;
  page?: number;
  pages?: number;
  filteredCount: number;
  perfumeCount: number;
  openCount: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [view, setView] = useState<View>("grid");
  const [stored, setStored] = useState(false);
  const [draftQuery, setDraftQuery] = useState(query);

  useEffect(() => {
    const storedView = localStorage.getItem(VIEW_KEY);
    if (storedView === "grid" || storedView === "simple" || storedView === "expanded") setView(storedView);
    setStored(true);
  }, []);

  useEffect(() => {
    if (!stored) return;
    localStorage.setItem(VIEW_KEY, view);
  }, [stored, view]);

  useEffect(() => {
    if (pending) return;
    setDraftQuery(query);
  }, [query, pending]);

  useEffect(() => {
    if (draftQuery === query) return;
    const handle = window.setTimeout(() => {
      navigate({ q: draftQuery, page: 1 });
    }, 250);
    return () => window.clearTimeout(handle);
    // Intentional: debounce only on draft text; navigate reads latest filters from closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQuery, query]);

  function navigate(next: { brand?: string; q?: string; sort?: string; open?: boolean; page?: number }) {
    const params = new URLSearchParams();
    const nextBrand = next.brand ?? brand;
    const nextQuery = next.q ?? draftQuery;
    const nextSort = next.sort ?? sort;
    const nextOpen = next.open ?? openOnly;
    const nextPage = next.page ?? page;
    if (nextBrand) params.set("brand", nextBrand);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextSort !== "name") params.set("sort", nextSort);
    if (nextOpen) params.set("open", "1");
    if (nextPage > 1) params.set("page", String(nextPage));
    const href = params.size > 0 ? `/admin/perfumes?${params.toString()}` : "/admin/perfumes";
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  const filtered = Boolean(query.trim() || openOnly || brand);

  return (
    <div className={cn("mt-5", pending && "opacity-80")}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <SearchInput value={draftQuery} onChange={setDraftQuery} placeholder="نام، برند یا اسلاگ" aria-label="جستجو در عطرها" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={view} defaultValue="grid" onValueChange={(next) => setView(next as View)}>
            <TabsList aria-label="مدل نمایش">
              {VIEWS.map((item) => (
                <TabsTrigger key={item.id} value={item.id}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {openCount > 0 ? (
            <Button
              type="button"
              size="sm"
              variant={openOnly ? "default" : "outline"}
              aria-pressed={openOnly}
              onClick={() => navigate({ open: !openOnly, page: 1 })}
            >
              موارد باز
            </Button>
          ) : null}
          <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
            <Select
              aria-label="برند"
              value={brand}
              onChange={(event) => navigate({ brand: event.target.value, page: 1 })}
              options={[{ value: "", label: "همهٔ برندها" }, ...brands.map((item) => ({ value: item.slug, label: item.nameFa }))]}
            />
          </div>
          <div className="min-w-0 flex-1 sm:w-36 sm:flex-none">
            <Select
              aria-label="مرتب‌سازی"
              value={sort}
              onChange={(event) => navigate({ sort: event.target.value, page: 1 })}
              options={SORTS.map((item) => ({ value: item.id, label: item.label }))}
            />
          </div>
        </div>
      </div>

      {filtered ? (
        <p className="mt-3 text-label text-muted-foreground">
          {faNum(filteredCount)} از {faNum(perfumeCount)}
          {brand ? ` · ${brands.find((item) => item.slug === brand)?.nameFa ?? brand}` : ""}
        </p>
      ) : null}

      {filteredCount === 0 ? (
        <EmptyState
          className="mt-3"
          title={
            brand && !query.trim() && !openOnly
              ? `عطری از ${brands.find((item) => item.slug === brand)?.nameFa ?? brand} در این فهرست نیست`
              : openOnly && !query.trim()
                ? "مورد بازی در این فهرست نیست"
                : "با این عبارت عطری نیست"
          }
        />
      ) : view === "simple" ? (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-surface border border-border bg-card">
          {rows.map((row) => (
            <li key={row.slug}>
              <SimpleRow row={row} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={view === "grid" ? "mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" : "mt-3 grid gap-2 lg:grid-cols-2"}>
          {rows.map((row) => (
            <li key={row.slug} className="min-w-0">
              {view === "grid" ? <GridCard row={row} /> : <ExpandedCard row={row} />}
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

function GridCard({ row }: { row: PerfumeRow }) {
  return (
    <article className="flex h-full flex-col rounded-surface border border-border bg-card p-3">
      <Link href={`/admin/perfumes/${row.slug}`} className="group flex min-w-0 flex-1 flex-col">
        <AccordMark accords={row.accords} />
        <span className="mt-2 block truncate text-body font-medium group-hover:underline">{row.nameFa}</span>
        <span className="mt-0.5 block truncate text-label text-muted-foreground">{row.brand}</span>
        <span className="mt-2 block truncate text-label text-muted-foreground">{row.priceLabel ?? "بدون قیمت"}</span>
      </Link>
      <IssueChips slug={row.slug} issues={row.issues} className="mt-2" />
    </article>
  );
}

function ExpandedCard({ row }: { row: PerfumeRow }) {
  return (
    <article className="flex h-full flex-col rounded-surface border border-border bg-card px-3.5 py-3">
      <Link href={`/admin/perfumes/${row.slug}`} className="group min-w-0">
        <span className="block text-body font-medium group-hover:underline">{row.nameFa}</span>
        <span className="mt-0.5 block truncate text-label text-muted-foreground">{row.nameEn}</span>
        <span className="mt-0.5 block text-label text-muted-foreground">
          {row.brand}
          {row.priceLabel ? ` · ${row.priceLabel}` : " · بدون قیمت"}
        </span>
      </Link>
      <span className="mt-2.5 block">
        <AccordMark accords={row.accords} names />
      </span>
      <IssueChips slug={row.slug} issues={row.issues} className="mt-2.5" />
    </article>
  );
}

function SimpleRow({ row }: { row: PerfumeRow }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5">
      <Link
        href={`/admin/perfumes/${row.slug}`}
        className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 sm:w-auto sm:grid-cols-[minmax(11rem,18rem)_8.5rem_10rem] sm:gap-x-6"
      >
        <span className="truncate text-body font-medium group-hover:underline">{row.nameFa}</span>
        <span className="text-label text-muted-foreground sm:hidden">{row.priceLabel ?? "بدون قیمت"}</span>
        <span className="col-span-2 truncate text-label text-muted-foreground sm:col-span-1">{row.brand}</span>
        <span className="hidden text-label text-muted-foreground sm:block">{row.priceLabel ?? "بدون قیمت"}</span>
      </Link>
      <IssueChips slug={row.slug} issues={row.issues} />
    </div>
  );
}

function IssueChips({ slug, issues, className }: { slug: string; issues: PerfumeIssue[]; className?: string }) {
  if (issues.length === 0) return null;
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {issues.map((issue) => (
        <Link
          key={`${issue.part}-${issue.label}`}
          href={issue.part === "shops" ? "/admin/shops/prices" : `/admin/perfumes/${slug}#${issue.part}`}
          className="inline-flex min-h-11 items-center"
        >
          <Badge variant="warning" className="rounded-full border border-border bg-muted px-2.5">
            {issue.label}
          </Badge>
        </Link>
      ))}
    </span>
  );
}
