"use server";

import { revalidatePath } from "next/cache";
import { requireSection } from "@/lib/auth/admin";
import { displayPhone, normalizePhone } from "@/lib/auth/phone";
import { createSellerApiKey, revokeSellerApiKey } from "@/lib/price/api-key";
import { ensureOfferBackfill } from "@/lib/admin/offer-feed";
import { db } from "@/prisma/db";

type Result =
  | { ok: true; token?: string; message?: string; owner?: { id: number; name: string; phone: string } | null }
  | { ok: false; error: string };

export async function issueShopApiKey(input: { slug?: unknown; label?: unknown }): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const slug = typeof input.slug === "string" ? input.slug : "";
  const label = typeof input.label === "string" ? input.label : "";
  const shop = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).first();
  if (!shop) return { ok: false, error: "فروشگاه پیدا نشد." };
  const key = await createSellerApiKey(slug, label);
  revalidatePath(`/admin/shops/${slug}`);
  revalidatePath("/admin/shops/ingest");
  return { ok: true, token: key.token, message: "کلید ساخته شد؛ فقط یک‌بار نشان داده می‌شود." };
}

export async function revokeShopApiKey(input: { id?: unknown; slug?: unknown }): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const id = typeof input.id === "number" ? input.id : Number(input.id);
  if (!Number.isFinite(id)) return { ok: false, error: "شناسه معتبر نیست." };
  await revokeSellerApiKey(id);
  if (typeof input.slug === "string") revalidatePath(`/admin/shops/${input.slug}`);
  revalidatePath("/admin/shops/ingest");
  return { ok: true, message: "کلید باطل شد." };
}

export async function resolveMatchRow(input: { id?: unknown; status?: unknown }): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const id = typeof input.id === "number" ? input.id : Number(input.id);
  const status = input.status === "dismissed" ? "dismissed" : "resolved";
  if (!Number.isFinite(id)) return { ok: false, error: "شناسه معتبر نیست." };
  await db.orm.aroma.OfferMatchQueue.where((row) => row.id.eq(id)).update({
    status,
    resolvedAt: new Date().toISOString(),
  });
  revalidatePath("/admin/shops/ingest");
  return { ok: true, message: status === "dismissed" ? "رد شد." : "حل شد." };
}

export async function runOfferBackfill(): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const result = await ensureOfferBackfill();
  if (result.skipped) return { ok: true, message: "قبلاً قیمت نرمال وجود داشت." };
  return { ok: true, message: `${result.created} پیشنهاد از کاتالوگ منتقل شد.` };
}

export async function setShopKind(input: {
  slug?: unknown;
  kind?: unknown;
  ingestChannel?: unknown;
  ownerUserId?: unknown;
}): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const slug = typeof input.slug === "string" ? input.slug : "";
  const kind = typeof input.kind === "string" ? input.kind : "online";
  const ingestChannel = typeof input.ingestChannel === "string" ? input.ingestChannel : "manual";
  if (!["online", "instagram", "blogger", "decant"].includes(kind)) return { ok: false, error: "نوع فروشنده معتبر نیست." };
  if (!["bot", "panel", "manual"].includes(ingestChannel)) return { ok: false, error: "کانال تغذیه معتبر نیست." };
  const ownerRaw = input.ownerUserId;
  const ownerUserId =
    ownerRaw == null || ownerRaw === ""
      ? null
      : typeof ownerRaw === "number"
        ? ownerRaw
        : Number(ownerRaw);
  if (ownerUserId != null && !Number.isFinite(ownerUserId)) return { ok: false, error: "شناسهٔ مالک معتبر نیست." };
  await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).update({
    kind: kind as "online" | "instagram" | "blogger" | "decant",
    ingestChannel: ingestChannel as "bot" | "panel" | "manual",
    ownerUserId,
  });
  revalidatePath(`/admin/shops/${slug}`);
  return { ok: true, message: "نوع فروشنده ذخیره شد." };
}

/** مالک پنل فروشنده را با شماره موبایل حساب کاربری وصل می‌کند. */
export async function setShopOwnerByPhone(input: { slug?: unknown; phone?: unknown }): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";
  if (!slug) return { ok: false, error: "فروشگاه مشخص نیست." };

  const shop = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).first();
  if (!shop) return { ok: false, error: "فروشگاه پیدا نشد." };

  const rawPhone = typeof input.phone === "string" ? input.phone.trim() : "";
  if (!rawPhone) {
    await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).update({ ownerUserId: null });
    revalidatePath(`/admin/shops/${slug}`);
    revalidatePath("/seller-desk");
    return { ok: true, message: "مالک پنل برداشته شد.", owner: null };
  }

  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, error: "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود." };

  const user = await db.orm.aroma.User.where((row) => row.phone.eq(phone)).select("id", "name", "phone", "active").first();
  if (!user) return { ok: false, error: "کاربری با این موبایل ثبت‌نام نکرده. اول /register بزند." };
  if (!user.active) return { ok: false, error: "این حساب غیرفعال است." };

  const taken = await db.orm.aroma.CatalogShop.where((row) => row.ownerUserId.eq(user.id)).first();
  if (taken && taken.slug !== slug) {
    return { ok: false, error: `این کاربر الان مالک «${taken.nameFa}» است.` };
  }

  await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).update({
    ownerUserId: user.id,
    ingestChannel: shop.ingestChannel === "manual" ? "panel" : shop.ingestChannel,
  });
  revalidatePath(`/admin/shops/${slug}`);
  revalidatePath("/seller-desk");
  return {
    ok: true,
    message: "مالک پنل ذخیره شد. کاربر از /seller-desk وارد می‌شود.",
    owner: { id: user.id, name: user.name, phone: displayPhone(user.phone) },
  };
}

export async function setOfferSponsored(input: { offerId?: unknown; sponsored?: unknown }): Promise<Result> {
  if (!(await requireSection("shops"))) return { ok: false, error: "به فروشگاه‌ها دسترسی نداری." };
  const offerId = typeof input.offerId === "number" ? input.offerId : Number(input.offerId);
  if (!Number.isFinite(offerId)) return { ok: false, error: "شناسه پیشنهاد معتبر نیست." };
  await db.orm.aroma.CatalogOffer.where((row) => row.id.eq(offerId)).update({ sponsored: input.sponsored === true });
  revalidatePath("/price", "layout");
  return { ok: true, message: input.sponsored === true ? "پیشنهاد ویژه شد." : "برچسب ویژه برداشته شد." };
}
