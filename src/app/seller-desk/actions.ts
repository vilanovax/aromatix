"use server";

import { revalidatePath } from "next/cache";
import { mirrorPerfumeOffers } from "@/lib/price/ingest";
import { currentSellerShop } from "@/lib/price/seller-auth";
import { isOfferCondition } from "@/lib/price/sku";
import { ensureVariant, upsertOffer } from "@/lib/price/store";
import { loadCatalog } from "@/lib/catalog-server";
import { getPerfume } from "@/lib/catalog";
import { db } from "@/prisma/db";

type Result = { ok: true; message?: string } | { ok: false; error: string };

export async function upsertSellerOffer(input: {
  perfumeSlug?: unknown;
  volumeMl?: unknown;
  condition?: unknown;
  concentration?: unknown;
  fillMl?: unknown;
  price?: unknown;
  stock?: unknown;
  href?: unknown;
}): Promise<Result> {
  const session = await currentSellerShop();
  if (!session) return { ok: false, error: "به پنل فروشنده دسترسی نداری." };
  await loadCatalog();

  const perfumeSlug = typeof input.perfumeSlug === "string" ? input.perfumeSlug.trim() : "";
  const perfume = getPerfume(perfumeSlug);
  if (!perfume) return { ok: false, error: "این عطر در کاتالوگ نیست. درخواست افزودن بفرست." };

  const volumeMl = typeof input.volumeMl === "number" ? input.volumeMl : Number(input.volumeMl);
  if (!Number.isFinite(volumeMl) || volumeMl <= 0) return { ok: false, error: "حجم معتبر نیست." };
  const condition = typeof input.condition === "string" && isOfferCondition(input.condition) ? input.condition : "sealed";
  const concentration = typeof input.concentration === "string" ? input.concentration : perfume.concentration ?? "";
  const fillMl = typeof input.fillMl === "number" ? input.fillMl : Number(input.fillMl || 0);
  const price = typeof input.price === "number" ? input.price : Number(input.price);
  if (!Number.isFinite(price) || price <= 0) return { ok: false, error: "قیمت معتبر نیست." };
  const stock = input.stock === "out_of_stock" || input.stock === "unknown" ? input.stock : "in_stock";
  const href = typeof input.href === "string" ? input.href.trim() : session.shop.website || session.shop.instagram;
  if (stock === "in_stock" && !/^https:\/\/\S+$/.test(href)) {
    return { ok: false, error: "برای موجود، لینک https لازم است." };
  }

  const variant = await ensureVariant({
    perfumeSlug,
    concentration,
    volumeMl: Math.round(volumeMl),
    condition,
    fillMl: Number.isFinite(fillMl) && fillMl > 0 ? Math.round(fillMl) : 0,
  });
  await upsertOffer({
    sellerSlug: session.shop.slug,
    variantId: variant.id,
    price: Math.round(price),
    stock,
    href,
    checkedAt: new Date().toISOString(),
    source: "panel",
  });
  await mirrorPerfumeOffers(perfumeSlug);
  const { afterCatalogMutation } = await import("@/lib/admin/after-catalog-mutation");
  afterCatalogMutation();
  revalidatePath(`/seller/${session.shop.slug}`);
  revalidatePath(`/price/p/${perfumeSlug}`);
  revalidatePath("/seller-desk");
  return { ok: true, message: "قیمت ذخیره شد." };
}

export async function requestMissingPerfume(input: { name?: unknown; note?: unknown }): Promise<Result> {
  const session = await currentSellerShop();
  if (!session) return { ok: false, error: "به پنل فروشنده دسترسی نداری." };
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (name.length < 2) return { ok: false, error: "نام عطر را بنویس." };
  await db.orm.aroma.OfferMatchQueue.create({
    sellerSlug: session.shop.slug,
    rawPerfume: name,
    rawPayload: JSON.stringify({ note, source: "seller-request" }),
    reason: "درخواست افزودن عطر از پنل فروشنده",
    status: "open",
  });
  return { ok: true, message: "درخواست ثبت شد." };
}
