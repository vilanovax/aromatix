import "dotenv/config";
import postgres from "@prisma/orm-postgres/runtime";
import type { Contract } from "../src/prisma/contract.d";
import contractJson from "../src/prisma/contract.json" with { type: "json" };

const SHOPS = [
  { slug: "shop-alpha", nameFa: "آلفا", nameEn: "Alpha" },
  { slug: "shop-beta", nameFa: "بتا", nameEn: "Beta" },
  { slug: "shop-gamma", nameFa: "گاما", nameEn: "Gamma" },
  { slug: "shop-delta", nameFa: "دلتا", nameEn: "Delta" },
  { slug: "shop-epsilon", nameFa: "اپسیلون", nameEn: "Epsilon" },
] as const;

const db = postgres<Contract>({
  contractJson,
  url: process.env.DATABASE_URL!,
});

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.close());

async function main() {
  const perfumes = await db.orm.aroma.CatalogPerfume.select("slug", "nameFa", "document").orderBy((row) => row.nameFa.asc()).limit(10).all();
  if (perfumes.length < 10) {
    console.error(`فقط ${perfumes.length} عطر در کاتالوگ است. ده تا لازم است.`);
    process.exitCode = 1;
    return;
  }

  const now = new Date().toISOString();
  const checkedOn = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Tehran",
  }).format(new Date());
  const shopSlugs = new Set<string>(SHOPS.map((shop) => shop.slug));

  for (const shop of SHOPS) {
    const existing = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(shop.slug)).select("slug").first();
    const fields = {
      nameFa: shop.nameFa,
      nameEn: shop.nameEn,
      description: "فروشگاه آزمایش قیمت.",
      website: `https://${shop.slug}.example`,
      instagram: "",
      telegram: "",
      phone: "",
      city: "تهران",
      active: true,
      kind: "online" as const,
      ingestChannel: "manual" as const,
    };
    if (existing) await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(shop.slug)).update(fields);
    else await db.orm.aroma.CatalogShop.create({ slug: shop.slug, ...fields });
  }

  for (const [perfumeIndex, perfume] of perfumes.entries()) {
    const skuKey = `${perfume.slug}|edp|100|sealed|0`;
    let variant = await db.orm.aroma.CatalogVariant.where((row) => row.skuKey.eq(skuKey)).select("id").first();
    if (!variant) {
      variant = await db.orm.aroma.CatalogVariant.create({
        perfumeSlug: perfume.slug,
        concentration: "edp",
        volumeMl: 100,
        condition: "sealed",
        fillMl: 0,
        skuKey,
      });
    }

    const offers = SHOPS.map((shop, shopIndex) => {
      const price = 2_000_000 + perfumeIndex * 1_000_000 + shopIndex * 500_000;
      return {
        shop: shop.nameFa,
        shopSlug: shop.slug,
        shopKind: "online",
        price,
        checkedAt: now,
        checkedOn,
        stock: "in_stock",
        stockConfirmed: true,
        href: `https://${shop.slug}.example/p/${perfume.slug}`,
        volumeMl: 100,
        condition: "sealed",
        concentration: "edp",
        source: "admin",
      };
    });

    for (const offer of offers) {
      const current = await db.orm.aroma.CatalogOffer.where((row) => row.sellerSlug.eq(offer.shopSlug))
        .where((row) => row.variantId.eq(variant.id))
        .select("id")
        .first();
      const data = {
        price: offer.price,
        stock: "in_stock" as const,
        href: offer.href,
        checkedAt: now,
        source: "admin" as const,
        sponsored: false,
        active: true,
      };
      if (current) await db.orm.aroma.CatalogOffer.where((row) => row.id.eq(current.id)).update(data);
      else await db.orm.aroma.CatalogOffer.create({ sellerSlug: offer.shopSlug, variantId: variant.id, ...data });
    }

    const document = JSON.parse(perfume.document) as { shops?: unknown[] };
    const previous = Array.isArray(document.shops) ? document.shops : [];
    const kept = previous.filter((item) => {
      if (!item || typeof item !== "object") return true;
      const slug = (item as { shopSlug?: unknown }).shopSlug;
      return typeof slug !== "string" || !shopSlugs.has(slug);
    });
    await db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(perfume.slug)).update({
      document: JSON.stringify({ ...document, shops: [...kept, ...offers] }),
      updatedAt: now,
    });
    console.log(`${perfume.nameFa}: ${offers.map((offer) => `${offer.shop} ${offer.price}`).join(" · ")}`);
  }

  console.log(`پنج فروشگاه و ${perfumes.length} عطر مشترک نوشته شد.`);
}
