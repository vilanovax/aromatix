import "server-only";
import { cache } from "react";
import type { ShopRow } from "@/app/admin/shop-index";
import { loadShopDesk } from "@/lib/admin/shop-desk";

export const SHOP_PAGE_SIZE = 40;

export type ShopListQuery = {
  q?: string;
  page?: string;
};

export type ShopList =
  | { ready: false }
  | {
      ready: true;
      rows: ShopRow[];
      total: number;
      activeCount: number;
      filteredCount: number;
      page: number;
      pages: number;
      query: string;
    };

export const loadShopList = cache(async (query: ShopListQuery = {}): Promise<ShopList> => {
  const desk = await loadShopDesk();
  if (!desk.ready) return { ready: false };

  const all: ShopRow[] = desk.shops.map((shop) => ({
    slug: shop.slug,
    nameFa: shop.nameFa,
    nameEn: shop.nameEn,
    city: shop.city,
    website: shop.website,
    active: shop.active,
    offerCount: desk.offerCounts[shop.slug] ?? 0,
  }));

  const needle = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";
  const filtered = needle
    ? all.filter((row) => [row.nameFa, row.nameEn, row.slug, row.city].some((value) => value.toLowerCase().includes(needle)))
    : all;
  filtered.sort((a, b) => a.nameFa.localeCompare(b.nameFa, "fa"));

  const pages = Math.max(1, Math.ceil(filtered.length / SHOP_PAGE_SIZE));
  const parsed = Number(query.page);
  const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
  const start = (page - 1) * SHOP_PAGE_SIZE;

  return {
    ready: true,
    rows: filtered.slice(start, start + SHOP_PAGE_SIZE),
    total: all.length,
    activeCount: all.filter((row) => row.active).length,
    filteredCount: filtered.length,
    page,
    pages,
    query: typeof query.q === "string" ? query.q : "",
  };
});
