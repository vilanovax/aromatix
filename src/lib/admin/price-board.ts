import "server-only";
import { cache } from "react";
import type { OfferStock } from "@/lib/types";
import { db } from "@/prisma/db";

const ROW_LIMIT = 24;

export type PriceShop = { slug: string; nameFa: string };

export type PriceCell = {
  shopSlug: string;
  price: number;
  stock: OfferStock;
};

export type PriceRow = {
  slug: string;
  nameFa: string;
  brand: string;
  cells: PriceCell[];
  cheapest: number | null;
};

export type PriceBoard = {
  shops: PriceShop[];
  rows: PriceRow[];
  shown: number;
  total: number;
};

export const loadPriceBoard = cache(async (shopSlug?: string): Promise<PriceBoard> => {
  const offers = shopSlug
    ? db.orm.aroma.CatalogOffer.where((row) => row.active.eq(true))
        .where((row) => row.sellerSlug.eq(shopSlug))
        .select("sellerSlug", "variantId", "price", "stock")
        .all()
    : db.orm.aroma.CatalogOffer.where((row) => row.active.eq(true)).select("sellerSlug", "variantId", "price", "stock").all();

  const [shopRows, offerRows, variantRows, perfumeRows, brandRows] = await Promise.all([
    db.orm.aroma.CatalogShop.select("slug", "nameFa", "active").orderBy((row) => row.nameFa.asc()).all(),
    offers,
    db.orm.aroma.CatalogVariant.select("id", "perfumeSlug").all(),
    db.orm.aroma.CatalogPerfume.select("slug", "nameFa", "brandSlug").all(),
    db.orm.aroma.CatalogBrand.select("slug", "nameFa").all(),
  ]);

  const perfumeOf = new Map(variantRows.map((row) => [row.id, row.perfumeSlug]));
  const nameOf = new Map(perfumeRows.map((row) => [row.slug, row]));
  const brandOf = new Map(brandRows.map((row) => [row.slug, row.nameFa]));
  const shopName = new Map(shopRows.map((row) => [row.slug, row.nameFa]));

  const grouped = new Map<string, Map<string, PriceCell>>();
  for (const offer of offerRows) {
    if (!shopName.has(offer.sellerSlug)) continue;
    const slug = perfumeOf.get(offer.variantId);
    if (!slug || !nameOf.has(slug)) continue;
    const stock = offer.stock === "in_stock" || offer.stock === "out_of_stock" || offer.stock === "unknown" ? offer.stock : "unknown";
    const cells = grouped.get(slug) ?? new Map<string, PriceCell>();
    const current = cells.get(offer.sellerSlug);
    if (!current || offer.price < current.price) cells.set(offer.sellerSlug, { shopSlug: offer.sellerSlug, price: offer.price, stock });
    grouped.set(slug, cells);
  }

  const used = new Set<string>();
  const cheapestShop = new Map<string, number>();
  for (const cells of grouped.values()) {
    for (const cell of cells.values()) {
      used.add(cell.shopSlug);
      if (cell.price <= 0 || cell.stock === "out_of_stock") continue;
      const current = cheapestShop.get(cell.shopSlug);
      if (current == null || cell.price < current) cheapestShop.set(cell.shopSlug, cell.price);
    }
  }
  const shops = shopRows
    .filter((shop) => used.has(shop.slug))
    .map((shop) => ({ slug: shop.slug, nameFa: shop.nameFa }))
    .sort(
      (a, b) =>
        (cheapestShop.get(a.slug) ?? Number.MAX_SAFE_INTEGER) - (cheapestShop.get(b.slug) ?? Number.MAX_SAFE_INTEGER) ||
        a.nameFa.localeCompare(b.nameFa, "fa"),
    );
  const rows = [...grouped.entries()]
    .map(([slug, cells]) => {
      const perfume = nameOf.get(slug);
      const list = [...cells.values()];
      const priced = list.filter((cell) => cell.price > 0 && cell.stock !== "out_of_stock");
      const cheapest = priced.length > 0 ? Math.min(...priced.map((cell) => cell.price)) : null;
      return {
        slug,
        nameFa: perfume?.nameFa ?? slug,
        brand: perfume ? (brandOf.get(perfume.brandSlug) ?? "") : "",
        cells: list,
        cheapest,
      };
    })
    .sort((a, b) => a.nameFa.localeCompare(b.nameFa, "fa") || a.slug.localeCompare(b.slug));

  return { shops, rows: rows.slice(0, ROW_LIMIT), shown: Math.min(rows.length, ROW_LIMIT), total: rows.length };
});
