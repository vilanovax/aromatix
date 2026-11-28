import "server-only";

import { formatCheckedOn } from "@/lib/admin/health";
import { allPerfumes, allShops, brandByName } from "@/lib/catalog";
import { catalogStoreStatus, loadCatalog } from "@/lib/catalog-server";
import {
  PRICE_JUMP,
  parseOfferFeed,
  type HeldOffer,
  type OfferApplyReport,
  type OfferFeed,
  type SkippedOffer,
} from "@/lib/offers";
import { isOfferCondition } from "@/lib/price/sku";
import { ensureVariant, markSellerOffersUnknown, upsertOffer } from "@/lib/price/store";
import type { OfferCondition, OfferSource, OfferStock, Perfume, ShopOffer } from "@/lib/types";
import { en, fa } from "@/lib/utils";
import { db } from "@/prisma/db";
import { revalidatePath } from "next/cache";

export type IngestReport = OfferApplyReport & { unmatched: number };

export type IngestResult = { ok: true; report: IngestReport } | { ok: false; error: string };

type ExtendedFeedRow = {
  line: number;
  shop: string;
  perfume: string;
  price: number;
  stock: OfferStock | null;
  checkedAt: string | null;
  href: string | null;
  volumeMl?: number | null;
  condition?: string | null;
  concentration?: string | null;
  fillMl?: number | null;
};

function isJump(previous: number, next: number) {
  if (previous <= 0) return true;
  return Math.abs(next - previous) / previous > PRICE_JUMP;
}

function parseExtendedRows(text: string): ExtendedFeedRow[] | null {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
  try {
    const value = JSON.parse(trimmed);
    const body = Array.isArray(value) ? { rows: value } : value;
    if (!body || typeof body !== "object") return null;
    const rows = (body as { rows?: unknown }).rows;
    if (!Array.isArray(rows)) return null;
    return rows.map((row, index) => {
      const item = (row && typeof row === "object" ? row : {}) as Record<string, unknown>;
      return {
        line: index + 1,
        shop: String(item.shop ?? item.shopSlug ?? ""),
        perfume: String(item.perfume ?? item.perfumeSlug ?? ""),
        price: Number(item.price),
        stock: typeof item.stock === "string" ? (item.stock as OfferStock) : null,
        checkedAt: typeof item.checkedAt === "string" ? item.checkedAt : typeof item.checked_at === "string" ? item.checked_at : null,
        href: typeof item.href === "string" ? item.href : typeof item.link === "string" ? item.link : null,
        volumeMl: typeof item.volumeMl === "number" ? item.volumeMl : item.volumeMl != null ? Number(en(String(item.volumeMl))) : null,
        condition: typeof item.condition === "string" ? item.condition : null,
        concentration: typeof item.concentration === "string" ? item.concentration : null,
        fillMl: typeof item.fillMl === "number" ? item.fillMl : item.fillMl != null ? Number(en(String(item.fillMl))) : null,
      };
    });
  } catch {
    return null;
  }
}

export async function commitNormalizedOfferFeed(input: {
  text?: unknown;
  mode?: unknown;
  shop?: unknown;
  acceptJumps?: unknown;
  source?: OfferSource;
}): Promise<IngestResult> {
  if ((await catalogStoreStatus()) !== "ready") {
    return { ok: false, error: "اول کاتالوگ اولیه را از نمای کلی منتشر کن." };
  }
  const parsed = parseOfferFeed(input);
  if (!parsed.ok) return parsed;

  const extended = typeof input.text === "string" ? parseExtendedRows(input.text) : null;
  const extendedByLine = new Map((extended ?? []).map((row) => [row.line, row]));

  await loadCatalog();
  const shops = allShops();
  const perfumes = allPerfumes();
  const perfumeBySlug = new Map(perfumes.map((item) => [item.slug, item]));
  const shopBySlug = new Map(shops.map((item) => [item.slug, item]));
  const source: OfferSource = input.source ?? "admin";
  const feed = parsed.feed;
  const accept = new Set(feed.accept);
  const now = new Date();
  const checkedAtNow = now.toISOString();
  const latest = now.getTime() + 24 * 60 * 60 * 1000;

  const skipped: SkippedOffer[] = [];
  const held: HeldOffer[] = [];
  let applied = 0;
  let unchanged = 0;
  let unmatched = 0;
  const coveredVariantIds = new Map<string, number[]>();
  const touchedPerfumes = new Set<string>();
  const shopSlugs = new Set<string>();

  for (const row of feed.rows) {
    const extra = extendedByLine.get(row.line);
    const shopSlug = row.shop || feed.shop || "";
    const perfumeSlug = row.perfume;
    if (!shopSlug || !perfumeSlug) {
      skipped.push({ line: row.line, reason: "فروشگاه یا عطر خالی است." });
      continue;
    }
    if (feed.shop && shopSlug !== feed.shop) {
      skipped.push({ line: row.line, reason: "این ردیف مال فروشگاه انتخاب‌شده نیست." });
      continue;
    }
    const shop = shopBySlug.get(shopSlug);
    if (!shop) {
      skipped.push({ line: row.line, reason: `فروشگاه «${shopSlug}» در فهرست نیست.` });
      continue;
    }
    const perfume = perfumeBySlug.get(perfumeSlug);
    if (!perfume) {
      unmatched += 1;
      await db.orm.aroma.OfferMatchQueue.create({
        sellerSlug: shopSlug,
        rawPerfume: perfumeSlug,
        rawPayload: JSON.stringify({ ...row, ...extra }),
        reason: "عطر در کاتالوگ پیدا نشد.",
        status: "open",
      });
      continue;
    }

    const volumeMl =
      typeof extra?.volumeMl === "number" && Number.isFinite(extra.volumeMl) && extra.volumeMl > 0
        ? Math.round(extra.volumeMl)
        : typeof perfume.volumeMl === "number" && perfume.volumeMl > 0
          ? perfume.volumeMl
          : 100;
    const conditionRaw = extra?.condition ?? "sealed";
    const condition: OfferCondition = isOfferCondition(conditionRaw) ? conditionRaw : "sealed";
    if (extra?.condition && !isOfferCondition(extra.condition)) {
      skipped.push({ line: row.line, reason: "وضعیت کالا معتبر نیست." });
      continue;
    }
    const concentration = extra?.concentration ?? perfume.concentration ?? "";
    const fillMl = typeof extra?.fillMl === "number" && extra.fillMl > 0 ? Math.round(extra.fillMl) : 0;

    if (!Number.isFinite(row.price) || row.price <= 0 || row.price > 1_000_000_000) {
      skipped.push({ line: row.line, reason: "قیمت معتبر نیست." });
      continue;
    }

    const variant = await ensureVariant({
      perfumeSlug,
      concentration,
      volumeMl,
      condition,
      fillMl,
    });

    const existing = await db.orm.aroma.CatalogOffer.where((item) => item.sellerSlug.eq(shopSlug))
      .where((item) => item.variantId.eq(variant.id))
      .first();

    const stock = (row.stock ?? (existing?.stock as OfferStock | undefined) ?? "unknown") as OfferStock;
    const href = row.href ?? existing?.href ?? (stock === "in_stock" ? shop.website : "");
    if (stock === "in_stock" && !/^https:\/\/\S+$/.test(href)) {
      skipped.push({ line: row.line, reason: "برای موجودی تأییدشده لینک باید با https:// شروع شود." });
      continue;
    }
    if (row.checkedAt && Date.parse(row.checkedAt) > latest) {
      skipped.push({ line: row.line, reason: "تاریخ بررسی در آینده است." });
      continue;
    }
    const checkedAt = row.checkedAt ?? existing?.checkedAt ?? checkedAtNow;
    const key = `${shopSlug}/${variant.id}`;

    if (existing && existing.price !== row.price && isJump(existing.price, row.price) && !feed.acceptJumps && !accept.has(key) && !accept.has(`${shopSlug}/${perfumeSlug}`)) {
      held.push({
        shop: shopSlug,
        shopName: shop.nameFa,
        perfume: perfumeSlug,
        perfumeName: perfume.nameFa,
        previous: existing.price,
        next: row.price,
      });
      continue;
    }

    if (
      existing &&
      existing.price === row.price &&
      existing.stock === stock &&
      existing.href === href &&
      existing.checkedAt === checkedAt
    ) {
      unchanged += 1;
      const list = coveredVariantIds.get(shopSlug) ?? [];
      list.push(variant.id);
      coveredVariantIds.set(shopSlug, list);
      shopSlugs.add(shopSlug);
      continue;
    }

    await upsertOffer({
      sellerSlug: shopSlug,
      variantId: variant.id,
      price: row.price,
      stock,
      href,
      checkedAt,
      source,
    });
    applied += 1;
    touchedPerfumes.add(perfumeSlug);
    shopSlugs.add(shopSlug);
    const list = coveredVariantIds.get(shopSlug) ?? [];
    list.push(variant.id);
    coveredVariantIds.set(shopSlug, list);
  }

  let unconfirmed = 0;
  if (feed.mode === "snapshot") {
    for (const [sellerSlug, variantIds] of coveredVariantIds) {
      unconfirmed += await markSellerOffersUnknown(sellerSlug, variantIds);
    }
  }

  for (const perfumeSlug of touchedPerfumes) {
    await mirrorPerfumeOffers(perfumeSlug);
  }

  const primaryShop = feed.shop || [...shopSlugs][0];
  if (primaryShop) {
    await db.orm.aroma.OfferIngestLog.create({
      sellerSlug: primaryShop,
      mode: feed.mode,
      source,
      applied,
      unchanged,
      unmatched,
      held: held.length,
      skipped: skipped.length,
      detail: JSON.stringify({ shops: [...shopSlugs], held: held.slice(0, 20) }),
    });
  }

  if (touchedPerfumes.size > 0) {
    const { afterCatalogMutation } = await import("@/lib/admin/after-catalog-mutation");
    afterCatalogMutation();
  }
  revalidatePath("/", "layout");
  revalidatePath("/price", "layout");

  return {
    ok: true,
    report: {
      applied,
      unchanged,
      unconfirmed,
      unmatched,
      held,
      skipped: skipped.sort((a, b) => a.line - b.line),
      shops: [...shopSlugs],
    },
  };
}

export async function mirrorPerfumeOffers(perfumeSlug: string) {
  const perfume = allPerfumes().find((item) => item.slug === perfumeSlug);
  if (!perfume) return;
  const brand = brandByName(perfume.brand);
  if (!brand) return;

  const variants = await db.orm.aroma.CatalogVariant.where((row) => row.perfumeSlug.eq(perfumeSlug)).all();
  const offers = variants.length
    ? await db.orm.aroma.CatalogOffer.where((row) => row.active.eq(true))
        .where((row) => row.variantId.in(variants.map((item) => item.id)))
        .all()
    : [];
  const shops = allShops();
  const shopBySlug = new Map(shops.map((item) => [item.slug, item]));
  const variantById = new Map(variants.map((item) => [item.id, item]));

  const shopsMirror: ShopOffer[] = [];
  for (const offer of offers) {
    const shop = shopBySlug.get(offer.sellerSlug);
    const variant = variantById.get(offer.variantId);
    if (!shop || !variant) continue;
    const stock = offer.stock as OfferStock;
    shopsMirror.push({
      shop: shop.nameFa,
      shopSlug: shop.slug,
      shopKind: shop.kind,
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

  const next: Perfume = { ...perfume, shops: shopsMirror };
  await db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(perfumeSlug)).update({
    document: JSON.stringify(next),
    updatedAt: new Date().toISOString(),
  });
}

/** Parse helper kept for API that receives already-structured JSON body. */
export function feedTextFromBody(body: unknown): string {
  if (typeof body === "string") return body;
  return JSON.stringify(body);
}

export function summarizeIngestReport(report: IngestReport) {
  return [
    `${fa(report.applied)} اعمال`,
    `${fa(report.unchanged)} بدون تغییر`,
    `${fa(report.unmatched)} بدون تطبیق`,
    `${fa(report.held.length)} نگه‌داشته`,
    `${fa(report.skipped.length)} ردشده`,
  ].join("، ");
}

export type { OfferFeed };
