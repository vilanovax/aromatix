import "server-only";

import { formatCheckedOn } from "@/lib/admin/health";
import { offerAvailability } from "@/lib/offer-stock";
import { buildSkuKey, isOfferCondition, normalizeConcentration } from "@/lib/price/sku";
import type { OfferCondition, OfferSource, OfferStock, Perfume, ShopOffer } from "@/lib/types";
import { db } from "@/prisma/db";

export type VariantInput = {
  perfumeSlug: string;
  concentration?: string | null;
  volumeMl: number;
  condition: OfferCondition;
  fillMl?: number | null;
};

export async function ensureVariant(input: VariantInput) {
  const concentration = normalizeConcentration(input.concentration);
  const fillMl = input.fillMl && input.fillMl > 0 ? input.fillMl : 0;
  const skuKey = buildSkuKey({
    perfumeSlug: input.perfumeSlug,
    concentration,
    volumeMl: input.volumeMl,
    condition: input.condition,
    fillMl,
  });
  const existing = await db.orm.aroma.CatalogVariant.where((row) => row.skuKey.eq(skuKey)).first();
  if (existing) return existing;
  return db.orm.aroma.CatalogVariant.create({
    perfumeSlug: input.perfumeSlug,
    concentration,
    volumeMl: input.volumeMl,
    condition: input.condition,
    fillMl,
    skuKey,
  });
}

export async function loadOffersForPerfume(perfumeSlug: string): Promise<ShopOffer[]> {
  const variants = await db.orm.aroma.CatalogVariant.where((row) => row.perfumeSlug.eq(perfumeSlug)).all();
  if (variants.length === 0) return [];
  const variantIds = variants.map((item) => item.id);
  const offers = await db.orm.aroma.CatalogOffer.where((row) => row.active.eq(true))
    .where((row) => row.variantId.in(variantIds))
    .all();
  const sellers = await db.orm.aroma.CatalogShop.where((row) => row.slug.in([...new Set(offers.map((item) => item.sellerSlug))])).all();
  const sellerBySlug = new Map(sellers.map((item) => [item.slug, item]));
  const variantById = new Map(variants.map((item) => [item.id, item]));

  const result: ShopOffer[] = [];
  for (const offer of offers) {
    const variant = variantById.get(offer.variantId);
    const seller = sellerBySlug.get(offer.sellerSlug);
    if (!variant || !seller || !seller.active) continue;
    const stock = offer.stock as OfferStock;
    result.push({
      shop: seller.nameFa,
      shopSlug: seller.slug,
      shopKind: seller.kind,
      price: offer.price,
      checkedAt: offer.checkedAt,
      checkedOn: formatCheckedOn(new Date(offer.checkedAt)),
      stock,
      stockConfirmed: stock === "in_stock",
      href: offer.href,
      offerId: offer.id,
      variantId: variant.id,
      volumeMl: variant.volumeMl,
      condition: variant.condition as OfferCondition,
      concentration: variant.concentration,
      fillMl: variant.fillMl,
      sponsored: offer.sponsored,
      source: offer.source as OfferSource,
    });
  }
  return result;
}

export async function loadOfferIndex(): Promise<Map<string, ShopOffer[]>> {
  const variants = await db.orm.aroma.CatalogVariant.all();
  if (variants.length === 0) return new Map();
  const offers = await db.orm.aroma.CatalogOffer.where((row) => row.active.eq(true)).all();
  const sellers = await db.orm.aroma.CatalogShop.all();
  const sellerBySlug = new Map(sellers.map((item) => [item.slug, item]));
  const variantById = new Map(variants.map((item) => [item.id, item]));
  const byPerfume = new Map<string, ShopOffer[]>();

  for (const offer of offers) {
    const variant = variantById.get(offer.variantId);
    const seller = sellerBySlug.get(offer.sellerSlug);
    if (!variant || !seller || !seller.active) continue;
    const stock = offer.stock as OfferStock;
    const row: ShopOffer = {
      shop: seller.nameFa,
      shopSlug: seller.slug,
      shopKind: seller.kind,
      price: offer.price,
      checkedAt: offer.checkedAt,
      checkedOn: formatCheckedOn(new Date(offer.checkedAt)),
      stock,
      stockConfirmed: stock === "in_stock",
      href: offer.href,
      offerId: offer.id,
      variantId: variant.id,
      volumeMl: variant.volumeMl,
      condition: variant.condition as OfferCondition,
      concentration: variant.concentration,
      fillMl: variant.fillMl,
      sponsored: offer.sponsored,
      source: offer.source as OfferSource,
    };
    const list = byPerfume.get(variant.perfumeSlug) ?? [];
    list.push(row);
    byPerfume.set(variant.perfumeSlug, list);
  }
  return byPerfume;
}

export async function upsertOffer(input: {
  sellerSlug: string;
  variantId: number;
  price: number;
  stock: OfferStock;
  href: string;
  checkedAt: string;
  source: OfferSource;
  sponsored?: boolean;
}) {
  const existing = await db.orm.aroma.CatalogOffer.where((row) => row.sellerSlug.eq(input.sellerSlug))
    .where((row) => row.variantId.eq(input.variantId))
    .first();
  if (existing) {
    return db.orm.aroma.CatalogOffer.where((row) => row.id.eq(existing.id)).update({
      price: input.price,
      stock: input.stock,
      href: input.href,
      checkedAt: input.checkedAt,
      source: input.source,
      sponsored: input.sponsored ?? existing.sponsored,
      active: true,
    });
  }
  return db.orm.aroma.CatalogOffer.create({
    sellerSlug: input.sellerSlug,
    variantId: input.variantId,
    price: input.price,
    stock: input.stock,
    href: input.href,
    checkedAt: input.checkedAt,
    source: input.source,
    sponsored: input.sponsored ?? false,
    active: true,
  });
}

export async function markSellerOffersUnknown(sellerSlug: string, keepVariantIds: number[]) {
  const rows = await db.orm.aroma.CatalogOffer.where((row) => row.sellerSlug.eq(sellerSlug))
    .where((row) => row.active.eq(true))
    .all();
  const keep = new Set(keepVariantIds);
  let count = 0;
  for (const row of rows) {
    if (keep.has(row.variantId)) continue;
    if (row.stock === "unknown") continue;
    await db.orm.aroma.CatalogOffer.where((item) => item.id.eq(row.id)).update({ stock: "unknown" });
    count += 1;
  }
  return count;
}

export function mirrorOffersOntoPerfume(perfume: Perfume, offers: ShopOffer[]): Perfume {
  return { ...perfume, shops: offers.map((offer) => ({ ...offer })) };
}

export function defaultConditionFromOffer(offer: ShopOffer): OfferCondition {
  if (offer.condition && isOfferCondition(offer.condition)) return offer.condition;
  return "sealed";
}

export function defaultVolumeFromPerfume(perfume: Perfume, offer?: ShopOffer) {
  if (typeof offer?.volumeMl === "number" && offer.volumeMl > 0) return offer.volumeMl;
  if (typeof perfume.volumeMl === "number" && perfume.volumeMl > 0) return perfume.volumeMl;
  return 100;
}

export { offerAvailability };
