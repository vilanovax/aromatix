import "server-only";
import { cache } from "react";
import type { ArticleRow } from "@/app/admin/article-index";
import { articleViewCounts, loadArticleDesk } from "@/lib/knowledge-server";
import { KNOWLEDGE_GROUPS, type KnowledgeGroup } from "@/lib/knowledge";

export const ARTICLE_PAGE_SIZE = 30;
export const ARTICLE_SORTS = ["order", "date", "views", "title"] as const;
export type ArticleSort = (typeof ARTICLE_SORTS)[number];
export type ArticleGroupFilter = KnowledgeGroup | "all";

export type ArticleDeskQuery = {
  q?: string;
  sort?: string;
  group?: string;
  page?: string;
};

export type ArticleListDesk =
  | { store: "offline" | "empty" }
  | {
      store: "ready";
      rows: ArticleRow[];
      total: number;
      activeCount: number;
      filteredCount: number;
      page: number;
      pages: number;
      sort: ArticleSort;
      group: ArticleGroupFilter;
      query: string;
    };

export const loadArticleList = cache(async (query: ArticleDeskQuery = {}): Promise<ArticleListDesk> => {
  const [{ store, articles }, views] = await Promise.all([loadArticleDesk(), articleViewCounts()]);
  if (store !== "ready") return { store };

  const all: ArticleRow[] = articles.map((entry) => ({
    slug: entry.slug,
    title: entry.title,
    group: entry.group,
    display: entry.display,
    active: entry.active,
    sort: entry.sort,
    publishedOn: entry.publishedOn,
    views: views.get(entry.slug) ?? 0,
  }));

  const sort = ARTICLE_SORTS.includes(query.sort as ArticleSort) ? (query.sort as ArticleSort) : "order";
  const group: ArticleGroupFilter =
    query.group && KNOWLEDGE_GROUPS.some((item) => item.id === query.group) ? (query.group as KnowledgeGroup) : "all";
  const needle = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";

  const filtered = all.filter((row) => {
    if (group !== "all" && row.group !== group) return false;
    if (!needle) return true;
    return `${row.title} ${row.slug} ${groupLabel(row.group)}`.toLowerCase().includes(needle);
  });
  filtered.sort((a, b) => compareRows(a, b, sort));

  const pages = Math.max(1, Math.ceil(filtered.length / ARTICLE_PAGE_SIZE));
  const parsed = Number(query.page);
  const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
  const start = (page - 1) * ARTICLE_PAGE_SIZE;

  return {
    store: "ready",
    rows: filtered.slice(start, start + ARTICLE_PAGE_SIZE),
    total: all.length,
    activeCount: all.filter((row) => row.active).length,
    filteredCount: filtered.length,
    page,
    pages,
    sort,
    group,
    query: typeof query.q === "string" ? query.q : "",
  };
});

function groupLabel(id: KnowledgeGroup) {
  return KNOWLEDGE_GROUPS.find((item) => item.id === id)?.label ?? id;
}

function compareRows(a: ArticleRow, b: ArticleRow, sort: ArticleSort) {
  if (sort === "date") return b.publishedOn.localeCompare(a.publishedOn) || a.sort - b.sort;
  if (sort === "views") return b.views - a.views || a.sort - b.sort;
  if (sort === "title") return a.title.localeCompare(b.title, "fa");
  return a.sort - b.sort;
}
