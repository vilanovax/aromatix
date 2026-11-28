import "server-only";
import { cache } from "react";
import type { PerfumeBrand, PerfumeRow } from "@/app/admin/perfume-index";
import { loadAdminCatalog, type AdminBrand, type AdminPerfume } from "@/lib/admin/catalog-cache";
import type { CatalogIssue } from "@/lib/admin/health";
import { loadIssueIndex } from "@/lib/admin/issue-index";
import { millionToman } from "@/lib/format";
import { offerAvailability } from "@/lib/offer-stock";

export const PERFUME_PAGE_SIZE = 48;

export const PERFUME_SORTS = ["name", "brand", "price-desc", "price-asc", "issues"] as const;
export type PerfumeSort = (typeof PERFUME_SORTS)[number];

export type PerfumeDesk =
  | { ready: false }
  | {
      ready: true;
      rows: PerfumeRow[];
      brands: AdminBrand[];
      perfumeCount: number;
      openPerfumes: number;
      issueCount: number;
      filteredCount: number;
      page: number;
      pages: number;
      sort: PerfumeSort;
      openOnly: boolean;
      query: string;
      brand: string;
    };

export type PerfumeDeskQuery = {
  brand?: string;
  q?: string;
  open?: string;
  sort?: string;
  page?: string;
};

type Candidate = {
  perfume: AdminPerfume;
  price: number | null;
  issueCount: number;
};

export const loadPerfumeDesk = cache(async (query: PerfumeDeskQuery = {}): Promise<PerfumeDesk> => {
  const [catalog, index] = await Promise.all([loadAdminCatalog(), loadIssueIndex()]);
  if (catalog.store !== "ready" || index.store !== "ready") return { ready: false };

  const brands = catalog.brands;
  const brandSlug = typeof query.brand === "string" && brands.some((item) => item.slug === query.brand) ? query.brand : "";
  const brandName = brands.find((item) => item.slug === brandSlug)?.nameFa ?? "";
  const openOnly = query.open === "1";
  const sort = PERFUME_SORTS.includes(query.sort as PerfumeSort) ? (query.sort as PerfumeSort) : "name";
  const needle = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";

  const filtered: Candidate[] = [];
  for (const perfume of catalog.perfumes) {
    if (brandName && perfume.brand !== brandName) continue;
    const issueCount = index.bySlug.get(perfume.slug)?.length ?? 0;
    if (openOnly && issueCount === 0) continue;
    if (
      needle &&
      ![perfume.nameFa, perfume.nameEn, perfume.brand, perfume.slug].some((value) => value.toLowerCase().includes(needle))
    ) {
      continue;
    }
    filtered.push({
      perfume,
      price: leadPrice(perfume.shops),
      issueCount,
    });
  }

  filtered.sort((a, b) => compareCandidates(a, b, sort));

  const pages = Math.max(1, Math.ceil(filtered.length / PERFUME_PAGE_SIZE));
  const parsed = Number(query.page);
  const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
  const start = (page - 1) * PERFUME_PAGE_SIZE;
  const rows = filtered.slice(start, start + PERFUME_PAGE_SIZE).map((item) => {
    const issues = index.bySlug.get(item.perfume.slug) ?? [];
    return slimRow(rowOf(item.perfume, issues, item.price));
  });

  return {
    ready: true,
    rows,
    brands,
    perfumeCount: catalog.perfumes.length,
    openPerfumes: index.openPerfumes,
    issueCount: index.issueCount,
    filteredCount: filtered.length,
    page,
    pages,
    sort,
    openOnly,
    query: typeof query.q === "string" ? query.q : "",
    brand: brandSlug,
  };
});

function slimRow(row: PerfumeRow): PerfumeRow {
  return {
    ...row,
    accords: row.accords.slice(0, 6),
  };
}

function rowOf(perfume: AdminPerfume, issues: CatalogIssue[], price: number | null): PerfumeRow {
  return {
    slug: perfume.slug,
    nameFa: perfume.nameFa,
    nameEn: perfume.nameEn,
    brand: perfume.brand,
    price,
    priceLabel: price == null ? null : millionToman(price),
    issues: uniqueIssues(issues),
    accords: perfume.accords,
  };
}

function uniqueIssues(issues: CatalogIssue[]) {
  const seen = new Set<string>();
  const rows: PerfumeRow["issues"] = [];
  for (const issue of issues) {
    if (seen.has(issue.kind)) continue;
    seen.add(issue.kind);
    rows.push({ label: issue.label, part: issue.part });
  }
  return rows;
}

function leadPrice(shops: AdminPerfume["shops"]) {
  if (shops.length === 0) return null;
  const rank = (shop: AdminPerfume["shops"][number]) => {
    const stock = offerAvailability(shop);
    if (stock === "in_stock") return 0;
    if (stock === "unknown") return 1;
    return 2;
  };
  const best = shops.reduce((lead, shop) => {
    const byStock = rank(shop) - rank(lead);
    if (byStock !== 0) return byStock < 0 ? shop : lead;
    return shop.price < lead.price ? shop : lead;
  });
  return best.price;
}

function compareCandidates(a: Candidate, b: Candidate, sort: PerfumeSort) {
  if (sort === "brand") {
    return a.perfume.brand.localeCompare(b.perfume.brand, "fa") || a.perfume.nameFa.localeCompare(b.perfume.nameFa, "fa");
  }
  if (sort === "price-desc" || sort === "price-asc") {
    const missing = sort === "price-desc" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    const delta = (a.price ?? missing) - (b.price ?? missing);
    return sort === "price-desc"
      ? -delta || a.perfume.nameFa.localeCompare(b.perfume.nameFa, "fa")
      : delta || a.perfume.nameFa.localeCompare(b.perfume.nameFa, "fa");
  }
  if (sort === "issues") {
    return b.issueCount - a.issueCount || a.perfume.nameFa.localeCompare(b.perfume.nameFa, "fa");
  }
  return a.perfume.nameFa.localeCompare(b.perfume.nameFa, "fa");
}

export type { PerfumeBrand };
