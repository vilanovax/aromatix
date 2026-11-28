import "server-only";
import { cache } from "react";
import { seedShops, type Shop } from "@/lib/catalog";
import { db } from "@/prisma/db";

export const catalogReady = cache(async () => {
  try {
    const row = await db.orm.aroma.CatalogPerfume.aggregate((aggregate) => ({ total: aggregate.count() }));
    return row.total > 0;
  } catch (error) {
    console.error(error);
    return false;
  }
});

export type ShopDesk =
  | { ready: false }
  | { ready: true; shops: Shop[]; offerCounts: Record<string, number> };

export const loadShopDesk = cache(async (): Promise<ShopDesk> => {
  try {
    const [ready, shops, counts] = await Promise.all([catalogReady(), loadShops(), offerCounts()]);
    if (!ready) return { ready: false };
    return { ready: true, shops, offerCounts: counts };
  } catch (error) {
    console.error(error);
    return { ready: false };
  }
});

async function loadShops(): Promise<Shop[]> {
  let rows = await db.orm.aroma.CatalogShop.orderBy((row) => row.nameFa.asc()).all();
  if (rows.length === 0) {
    for (const shop of seedShops) {
      const existing = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(shop.slug)).select("slug").first();
      if (!existing) await db.orm.aroma.CatalogShop.create(shop);
    }
    rows = await db.orm.aroma.CatalogShop.orderBy((row) => row.nameFa.asc()).all();
  }
  return rows.map((shop) => ({
    slug: shop.slug,
    nameFa: shop.nameFa,
    nameEn: shop.nameEn,
    description: shop.description,
    website: shop.website,
    instagram: shop.instagram,
    telegram: shop.telegram,
    phone: shop.phone,
    city: shop.city,
    active: shop.active,
    kind: shop.kind ?? "online",
    ingestChannel: shop.ingestChannel ?? "manual",
    ownerUserId: shop.ownerUserId ?? null,
  }));
}

async function offerCounts() {
  const rows = await db.orm.aroma.CatalogOffer.groupBy("sellerSlug").aggregate((aggregate) => ({ total: aggregate.count() }));
  return Object.fromEntries(rows.map((row) => [row.sellerSlug, row.total]));
}
