import "server-only";
import { cache } from "react";
import type { BrandRow } from "@/app/admin/brand-index";
import { readBrandPins } from "@/lib/admin/brand-pins";
import { db } from "@/prisma/db";

export const BRAND_PAGE_SIZE = 36;
export const BRAND_SORTS = ["name-asc", "name-desc", "count-desc", "count-asc"] as const;
export type BrandSort = (typeof BRAND_SORTS)[number];

export type BrandDeskQuery = {
  q?: string;
  sort?: string;
  page?: string;
  hide?: string;
};

export type BrandDesk =
  | { ready: false }
  | {
      ready: true;
      rows: BrandRow[];
      pins: string[];
      total: number;
      activeCount: number;
      filteredCount: number;
      page: number;
      pages: number;
      sort: BrandSort;
      query: string;
      hideInactive: boolean;
    };

export const loadBrandDesk = cache(async (query: BrandDeskQuery = {}): Promise<BrandDesk> => {
  try {
    const [brands, counts, pins] = await Promise.all([
      db.orm.aroma.CatalogBrand.orderBy((row) => row.nameFa.asc()).select("slug", "nameFa", "nameEn", "active").all(),
      db.orm.aroma.CatalogPerfume.groupBy("brandSlug").aggregate((aggregate) => ({ total: aggregate.count() })),
      readBrandPins(),
    ]);
    const perfumeTotal = counts.reduce((sum, row) => sum + row.total, 0);
    if (brands.length === 0 || perfumeTotal === 0) return { ready: false };
    const countOf = new Map(counts.map((row) => [row.brandSlug, row.total]));
    const all: BrandRow[] = brands.map((brand) => ({
      slug: brand.slug,
      nameFa: brand.nameFa,
      nameEn: brand.nameEn,
      active: brand.active,
      perfumeCount: countOf.get(brand.slug) ?? 0,
    }));

    const sort = BRAND_SORTS.includes(query.sort as BrandSort) ? (query.sort as BrandSort) : "name-asc";
    const hideInactive = query.hide === "1";
    const needle = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";
    const filtered = all.filter((row) => {
      if (hideInactive && !row.active) return false;
      if (!needle) return true;
      return [row.nameFa, row.nameEn, row.slug].some((value) => value.toLowerCase().includes(needle));
    });

    const stuck = new Set(pins);
    const compare = bySort(sort);
    filtered.sort((a, b) => {
      const aPin = stuck.has(a.slug);
      const bPin = stuck.has(b.slug);
      if (aPin !== bPin) return aPin ? -1 : 1;
      return compare(a, b);
    });

    const pages = Math.max(1, Math.ceil(filtered.length / BRAND_PAGE_SIZE));
    const parsed = Number(query.page);
    const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
    const start = (page - 1) * BRAND_PAGE_SIZE;

    return {
      ready: true,
      rows: filtered.slice(start, start + BRAND_PAGE_SIZE),
      pins,
      total: all.length,
      activeCount: all.filter((row) => row.active).length,
      filteredCount: filtered.length,
      page,
      pages,
      sort,
      query: typeof query.q === "string" ? query.q : "",
      hideInactive,
    };
  } catch (error) {
    console.error(error);
    return { ready: false };
  }
});

function bySort(sort: BrandSort) {
  return (a: BrandRow, b: BrandRow) => {
    if (sort === "count-asc" || sort === "count-desc") {
      const diff = a.perfumeCount - b.perfumeCount;
      if (diff !== 0) return sort === "count-asc" ? diff : -diff;
    }
    const byName = a.nameFa.localeCompare(b.nameFa, "fa") || a.nameEn.localeCompare(b.nameEn, "en") || a.slug.localeCompare(b.slug);
    return sort === "name-desc" ? -byName : byName;
  };
}
