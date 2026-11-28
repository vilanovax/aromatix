import "server-only";

import { allPerfumes, allShops } from "@/lib/catalog";
import { loadCatalog } from "@/lib/catalog-server";
import { offerAvailability } from "@/lib/offer-stock";
import { defaultConditionFromOffer, defaultVolumeFromPerfume, ensureVariant, upsertOffer } from "@/lib/price/store";
import { db } from "@/prisma/db";

export async function backfillOffersFromDocuments() {
  await loadCatalog();
  const existing = await db.orm.aroma.CatalogOffer.select("id").limit(1).all();
  if (existing.length > 0) return { ok: true as const, created: 0, skipped: true as const };

  const shops = allShops();
  const shopBySlug = new Map(shops.map((item) => [item.slug, item]));
  const shopByName = new Map(shops.map((item) => [item.nameFa, item]));
  let created = 0;

  for (const perfume of allPerfumes()) {
    for (const offer of perfume.shops) {
      const shop = (offer.shopSlug && shopBySlug.get(offer.shopSlug)) || shopByName.get(offer.shop);
      if (!shop) continue;
      const variant = await ensureVariant({
        perfumeSlug: perfume.slug,
        concentration: perfume.concentration ?? "",
        volumeMl: defaultVolumeFromPerfume(perfume, offer),
        condition: defaultConditionFromOffer(offer),
        fillMl: offer.fillMl ?? 0,
      });
      await upsertOffer({
        sellerSlug: shop.slug,
        variantId: variant.id,
        price: offer.price,
        stock: offerAvailability(offer),
        href: offer.href,
        checkedAt: offer.checkedAt ?? new Date().toISOString(),
        source: "admin",
      });
      created += 1;
    }
  }

  return { ok: true as const, created, skipped: false as const };
}
