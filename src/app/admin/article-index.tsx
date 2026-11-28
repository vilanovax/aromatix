"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { moveArticle, setArticleActive } from "@/app/admin/learn-actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ArticleGroupFilter, ArticleSort } from "@/lib/admin/article-desk";
import { KNOWLEDGE_GROUPS, type ArticleDisplay, type KnowledgeGroup } from "@/lib/knowledge";
import { formatShamsi } from "@/lib/jalali";
import { cn, faNum } from "@/lib/format";

export type ArticleRow = {
  slug: string;
  title: string;
  group: KnowledgeGroup;
  display: ArticleDisplay;
  active: boolean;
  sort: number;
  publishedOn: string;
  views: number;
};

const SORTS = [
  { id: "order", label: "ترتیب" },
  { id: "date", label: "تاریخ" },
  { id: "views", label: "بازدید" },
  { id: "title", label: "عنوان" },
] as const;

export function ArticleIndex({
  rows,
  total,
  filteredCount,
  page = 1,
  pages = 1,
  sort = "order",
  group = "all",
  query = "",
}: {
  rows: ArticleRow[];
  total: number;
  filteredCount: number;
  page?: number;
  pages?: number;
  sort?: ArticleSort;
  group?: ArticleGroupFilter;
  query?: string;
}) {
  const router = useRouter();
  const [navPending, startTransition] = useTransition();
  const [draftQuery, setDraftQuery] = useState(query);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canReorder = sort === "order" && group === "all" && !query.trim() && page === 1;
  const narrowed = Boolean(query.trim()) || group !== "all";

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

  function navigate(next: { q?: string; sort?: string; group?: string; page?: number }) {
    const params = new URLSearchParams();
    const nextQuery = next.q ?? draftQuery;
    const nextSort = next.sort ?? sort;
    const nextGroup = next.group ?? group;
    const nextPage = next.page ?? page;
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextSort !== "order") params.set("sort", nextSort);
    if (nextGroup !== "all") params.set("group", nextGroup);
    if (nextPage > 1) params.set("page", String(nextPage));
    const href = params.size > 0 ? `/admin/learn?${params.toString()}` : "/admin/learn";
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  async function toggle(row: ArticleRow) {
    const next = !row.active;
    if (!next && !window.confirm("این مقاله از دانستنی‌ها و دستیار پنهان می‌شود.")) return;
    setPending(row.slug);
    setError(null);
    const result = await setArticleActive({ slug: row.slug, active: next });
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  async function move(row: ArticleRow, direction: "up" | "down") {
    setPending(row.slug);
    setError(null);
    const result = await moveArticle({ slug: row.slug, direction });
    setPending(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className={cn("mt-5", navPending && "opacity-80")}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <SearchInput value={draftQuery} onChange={setDraftQuery} placeholder="عنوان یا اسلاگ" aria-label="جستجو در دانستنی‌ها" />
        </div>
        <div className="min-w-0 sm:w-36">
          <Select
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(event) => navigate({ sort: event.target.value, page: 1 })}
            options={SORTS.map((item) => ({ value: item.id, label: item.label }))}
          />
        </div>
      </div>

      <Tabs value={group} defaultValue="all" onValueChange={(next) => navigate({ group: next, page: 1 })} className="mt-3">
        <TabsList aria-label="دسته‌ها">
          <TabsTrigger value="all">همه</TabsTrigger>
          {KNOWLEDGE_GROUPS.map((item) => (
            <TabsTrigger key={item.id} value={item.id}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {narrowed ? (
        <p className="mt-3 text-label text-muted-foreground">
          {faNum(filteredCount)} از {faNum(total)}
          {sort === "order" ? ". جابه‌جایی در فهرست کامل است." : ""}
        </p>
      ) : canReorder ? (
        <p className="mt-3 text-label text-muted-foreground">بالا و پایین، ترتیب صفحهٔ عمومی را عوض می‌کند.</p>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-3">
          {error}
        </Alert>
      ) : null}

      {filteredCount === 0 ? (
        <EmptyState className="mt-4" title={group !== "all" && !query.trim() ? "در این دسته مقاله‌ای نیست" : "با این عبارت مقاله‌ای نیست"} />
      ) : (
        <ul className="mt-3 overflow-hidden rounded-surface border border-border bg-card">
          {rows.map((row, index) => (
            <li key={row.slug} className={index === 0 ? undefined : "border-t border-border"}>
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:px-3.5">
                <Link href={`/admin/learn/${row.slug}`} className="min-w-0 flex-1 rounded-control hover:underline">
                  <span className={cn("block text-pretty text-body font-medium", row.active ? "text-foreground" : "text-muted-foreground")}>{row.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-label text-muted-foreground">
                    <span>{groupLabel(row.group)}</span>
                    <span aria-hidden>·</span>
                    <span>{row.display === "card" ? "کارت شاخص" : "ردیف"}</span>
                    <span aria-hidden>·</span>
                    <span>{formatShamsi(row.publishedOn)}</span>
                    <span aria-hidden>·</span>
                    <span className={row.views > 0 ? "text-foreground" : undefined}>{faNum(row.views)} بازدید</span>
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  {canReorder ? (
                    <span className="flex gap-1">
                      <Button type="button" size="icon" variant="outline" aria-label="بالاتر" disabled={pending !== null || index === 0} onClick={() => move(row, "up")}>
                        <ChevronDown className="rotate-180" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label="پایین‌تر"
                        disabled={pending !== null || index === rows.length - 1}
                        onClick={() => move(row, "down")}
                      >
                        <ChevronDown />
                      </Button>
                    </span>
                  ) : null}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{pending === row.slug ? "…" : row.active ? "فعال" : "پنهان"}</span>
                    <Switch
                      checked={row.active}
                      disabled={pending === row.slug}
                      aria-label={row.active ? "فعال" : "پنهان"}
                      onCheckedChange={(next) => {
                        if (next === row.active) return;
                        void toggle(row);
                      }}
                    />
                  </div>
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

function groupLabel(id: KnowledgeGroup) {
  return KNOWLEDGE_GROUPS.find((item) => item.id === id)?.label ?? id;
}
