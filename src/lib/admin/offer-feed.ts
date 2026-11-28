import "server-only";

import { revalidatePath } from "next/cache";
import { requireSection } from "@/lib/auth/admin";
import { allPerfumes, allShops } from "@/lib/catalog";
import { catalogStoreStatus, loadCatalog } from "@/lib/catalog-server";
import { offersToCsv } from "@/lib/offers";
import { commitNormalizedOfferFeed, type IngestResult } from "@/lib/price/ingest";
import { backfillOffersFromDocuments } from "@/lib/price/backfill";

export type OfferFeedResult = IngestResult;

export async function commitOfferFeed(input: {
  text?: unknown;
  mode?: unknown;
  shop?: unknown;
  acceptJumps?: unknown;
}): Promise<OfferFeedResult> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  await backfillOffersFromDocuments().catch((error) => console.error(error));
  return commitNormalizedOfferFeed({ ...input, source: "admin" });
}

export async function exportOfferCsv(shopSlug?: string) {
  if (!(await requireSection("shops"))) return { ok: false as const, status: 403, error: "به فروشگاه‌ها دسترسی نداری." };
  if ((await catalogStoreStatus()) !== "ready") return { ok: false as const, status: 409, error: "اول کاتالوگ اولیه را از نمای کلی منتشر کن." };
  await loadCatalog();
  const shops = allShops();
  const shop = shopSlug ? shops.find((item) => item.slug === shopSlug) : undefined;
  if (shopSlug && !shop) return { ok: false as const, status: 404, error: "این فروشگاه در فهرست نیست." };
  return {
    ok: true as const,
    csv: offersToCsv(
      allPerfumes(),
      shops.map((item) => ({ slug: item.slug, nameFa: item.nameFa, website: item.website })),
      shop?.slug,
    ),
  };
}

export async function ensureOfferBackfill() {
  const result = await backfillOffersFromDocuments();
  revalidatePath("/", "layout");
  return result;
}
