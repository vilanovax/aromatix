"use server";

import { or } from "@prisma/orm-postgres/orm-client";
import { revalidatePath } from "next/cache";
import { afterCatalogMutation } from "@/lib/admin/after-catalog-mutation";
import { readBrandPins, writeBrandPins } from "@/lib/admin/brand-pins";
import { parsePerfumeInput, type PerfumeInput } from "@/lib/admin/perfume-input";
import type { PerfumeFormOption } from "@/lib/admin/perfume-form-types";
import { requireSection } from "@/lib/auth/admin";
import { catalogStoreStatus, loadCatalog } from "@/lib/catalog-server";
import { allBrands, allPerfumes, brandByName, seedSnapshot } from "@/lib/catalog";
import type { Perfume } from "@/lib/types";
import { db } from "@/prisma/db";

export type ActionResult = { ok: true; slug?: string } | { ok: false; error: string };

function denied(): ActionResult {
  return { ok: false, error: "به مدیریت دسترسی نداری." };
}

type PublishKind = "catalog" | "brand" | "shop";

function publish(kind: PublishKind = "catalog") {
  afterCatalogMutation();
  revalidatePath("/admin", "layout");
  revalidatePath("/");
  if (kind === "catalog") {
    revalidatePath("/brands", "layout");
    revalidatePath("/price", "layout");
    revalidatePath("/perfume", "layout");
    revalidatePath("/guide");
    return;
  }
  if (kind === "brand") {
    revalidatePath("/brands", "layout");
    revalidatePath("/perfume", "layout");
    return;
  }
  revalidatePath("/price", "layout");
}

async function writePerfume(perfume: Perfume) {
  const brand = brandByName(perfume.brand);
  if (!brand) return denied();
  const document = JSON.stringify(perfume);
  const existing = await db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(perfume.slug)).select("slug").first();
  const data = {
    nameFa: perfume.nameFa,
    nameEn: perfume.nameEn,
    brandSlug: brand.slug,
    document,
    updatedAt: new Date().toISOString(),
  };
  if (existing) {
    await db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(perfume.slug)).update(data);
  } else {
    await db.orm.aroma.CatalogPerfume.create({ slug: perfume.slug, ...data });
  }
  publish();
  return { ok: true as const, slug: perfume.slug };
}

/** Async similar-perfume search for the admin form (avoids shipping the full peer list). */
export async function searchPerfumePeers(query: string, exclude?: string): Promise<PerfumeFormOption[]> {
  const admin = await requireSection("perfumes");
  if (!admin) return [];
  const needle = foldPeerQuery(query);
  if (needle.length < 1) return [];
  const pattern = `%${escapeIlike(needle)}%`;
  try {
    const [brands, rows] = await Promise.all([
      db.orm.aroma.CatalogBrand.select("slug", "nameFa").all(),
      db.orm.aroma.CatalogPerfume.where((row) => or(row.nameFa.ilike(pattern), row.nameEn.ilike(pattern), row.slug.ilike(pattern)))
        .select("slug", "nameFa", "brandSlug")
        .limit(12)
        .all(),
    ]);
    const brandName = new Map(brands.map((brand) => [brand.slug, brand.nameFa]));
    return rows
      .filter((row) => row.slug !== exclude)
      .map((row) => {
        const brand = brandName.get(row.brandSlug) ?? "";
        const label = brand ? `${row.nameFa}، ${brand}` : row.nameFa;
        return {
          value: row.slug,
          label,
          haystack: foldPeerQuery(`${row.nameFa} ${brand} ${row.slug}`),
        };
      });
  } catch (error) {
    console.error(error);
    return [];
  }
}

function foldPeerQuery(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function escapeIlike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function savePerfume(input: PerfumeInput, slugLocked?: string): Promise<ActionResult> {
  if (!(await requireSection("perfumes"))) return denied();
  if ((await catalogStoreStatus()) !== "ready") {
    return { ok: false, error: "اول کاتالوگ اولیه را از نمای کلی منتشر کن." };
  }
  await loadCatalog();
  const known = allPerfumes().map((perfume) => perfume.slug);
  const parsed = parsePerfumeInput(input, { slugLocked, knownSlugs: known });
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const previous = slugLocked ? allPerfumes().find((perfume) => perfume.slug === slugLocked) : undefined;
  const perfume: Perfume = {
    ...parsed.value,
    shops: previous?.shops ?? [],
    ...(previous?.remindsOf?.length ? { remindsOf: previous.remindsOf } : {}),
    ...(previous?.family ? { family: previous.family } : {}),
    ...(previous?.sourceUrl ? { sourceUrl: previous.sourceUrl } : {}),
  };
  try {
    return await writePerfume(perfume);
  } catch (error) {
    console.error(error);
    return { ok: false, error: "ذخیره نشد. کمی بعد دوباره امتحان کن." };
  }
}

export async function deletePerfume(slug: string): Promise<ActionResult> {
  if (!(await requireSection("perfumes"))) return denied();
  await loadCatalog();
  if (!allPerfumes().some((perfume) => perfume.slug === slug)) {
    return { ok: false, error: "این عطر در کاتالوگ نیست." };
  }
  try {
    const rows = await db.orm.aroma.CatalogPerfume.all();
    for (const row of rows) {
      if (row.slug === slug) continue;
      const perfume = JSON.parse(row.document) as Perfume;
      if (!perfume.similar?.includes(slug)) continue;
      perfume.similar = perfume.similar.filter((item) => item !== slug);
      await db.orm.aroma.CatalogPerfume.where((item) => item.slug.eq(row.slug)).update({
        document: JSON.stringify(perfume),
        updatedAt: new Date().toISOString(),
      });
    }
    await db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(slug)).delete();
    publish();
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "حذف نشد." };
  }
}

export async function publishSeedCatalog(): Promise<ActionResult> {
  if (!(await requireSection("overview"))) return denied();
  try {
    const existing = await db.orm.aroma.CatalogPerfume.select("slug").all();
    if (existing.length > 0) return { ok: false, error: "کاتالوگ قبلاً منتشر شده." };
    const seed = seedSnapshot();
    for (const brand of seed.brands) {
      await db.orm.aroma.CatalogBrand.create(brand);
    }
    for (const shop of seed.shops) {
      await db.orm.aroma.CatalogShop.create(shop);
    }
    const now = new Date().toISOString();
    for (const perfume of seed.perfumes) {
      const brand = seed.brands.find((item) => item.nameFa === perfume.brand);
      if (!brand) continue;
      await db.orm.aroma.CatalogPerfume.create({
        slug: perfume.slug,
        nameFa: perfume.nameFa,
        nameEn: perfume.nameEn,
        brandSlug: brand.slug,
        document: JSON.stringify(perfume),
        updatedAt: now,
      });
    }
    publish();
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "انتشار کاتالوگ اولیه نشد." };
  }
}

function readBrandFields(input: {
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  logo?: unknown;
  website?: unknown;
  instagram?: unknown;
  active?: unknown;
}) {
  const nameFa = typeof input.nameFa === "string" ? input.nameFa.trim().replace(/\s+/g, " ") : "";
  const nameEn = typeof input.nameEn === "string" ? input.nameEn.trim().replace(/\s+/g, " ") : "";
  const description = typeof input.description === "string" ? input.description.trim().replace(/\s+/g, " ") : "";
  const active = input.active !== false;
  if (nameFa.length < 2 || nameFa.length > 40 || nameEn.length < 2 || nameEn.length > 40) {
    return { ok: false as const, error: "نام فارسی و انگلیسی برند را بنویس." };
  }
  if (description.length > 400) return { ok: false as const, error: "توضیح برند حداکثر ۴۰۰ حرف باشد." };
  const logo = cleanLine(input.logo, 300);
  const website = cleanLine(input.website, 200);
  const instagram = cleanLine(input.instagram, 120);
  if (logo && !isBrandLogo(logo)) {
    return { ok: false as const, error: "لوگو باید مسیر داخلی با / یا لینک https باشد." };
  }
  if (website && !/^https:\/\/\S+$/.test(website)) {
    return { ok: false as const, error: "وب‌سایت باید با https:// شروع شود." };
  }
  return { ok: true as const, nameFa, nameEn, description, logo, website, instagram, active };
}

function isBrandLogo(value: string) {
  return value.startsWith("/") || /^https:\/\/\S+$/.test(value);
}

export async function createBrand(input: {
  slug?: unknown;
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  logo?: unknown;
  website?: unknown;
  instagram?: unknown;
}): Promise<ActionResult> {
  if (!(await requireSection("brands"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "اسلاگ برند فقط حرف کوچک، عدد و خط تیره باشد." };
  const fields = readBrandFields({ ...input, active: true });
  if (!fields.ok) return fields;
  await loadCatalog();
  if (allBrands().some((brand) => brand.slug === slug || brand.nameFa === fields.nameFa)) {
    return { ok: false, error: "این برند قبلاً هست." };
  }
  try {
    const stored = await db.orm.aroma.CatalogPerfume.select("slug").all();
    if (stored.length === 0) return { ok: false, error: "اول کاتالوگ اولیه را منتشر کن." };
    await db.orm.aroma.CatalogBrand.create({
      slug,
      nameFa: fields.nameFa,
      nameEn: fields.nameEn,
      description: fields.description,
      logo: fields.logo,
      website: fields.website,
      instagram: fields.instagram,
      active: true,
    });
    publish("brand");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "برند ذخیره نشد." };
  }
}

export async function updateBrand(input: {
  slug?: unknown;
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  logo?: unknown;
  website?: unknown;
  instagram?: unknown;
  active?: unknown;
}): Promise<ActionResult> {
  if (!(await requireSection("brands"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug : "";
  const fields = readBrandFields(input);
  if (!fields.ok) return fields;
  await loadCatalog();
  const current = allBrands().find((brand) => brand.slug === slug);
  if (!current) return { ok: false, error: "این برند در کاتالوگ نیست." };
  if (allBrands().some((brand) => brand.slug !== slug && brand.nameFa === fields.nameFa)) {
    return { ok: false, error: "برند دیگری با این نام فارسی هست." };
  }
  try {
    await db.orm.aroma.CatalogBrand.where((row) => row.slug.eq(slug)).update({
      nameFa: fields.nameFa,
      nameEn: fields.nameEn,
      description: fields.description,
      logo: fields.logo,
      website: fields.website,
      instagram: fields.instagram,
      active: fields.active,
    });
    const renamed = current.nameFa !== fields.nameFa;
    if (renamed) {
      const rows = await db.orm.aroma.CatalogPerfume.where((row) => row.brandSlug.eq(slug)).all();
      for (const row of rows) {
        const perfume = JSON.parse(row.document) as Perfume;
        perfume.brand = fields.nameFa;
        await db.orm.aroma.CatalogPerfume.where((item) => item.slug.eq(row.slug)).update({
          document: JSON.stringify(perfume),
          updatedAt: new Date().toISOString(),
        });
      }
    }
    publish(renamed ? "catalog" : "brand");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "برند ذخیره نشد." };
  }
}

function cleanLine(value: unknown, max: number) {
  const text = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return text.slice(0, max);
}

function readShopFields(input: {
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  website?: unknown;
  instagram?: unknown;
  telegram?: unknown;
  phone?: unknown;
  city?: unknown;
  active?: unknown;
}) {
  const nameFa = cleanLine(input.nameFa, 40);
  const nameEn = cleanLine(input.nameEn, 40);
  const description = cleanLine(input.description, 400);
  const website = cleanLine(input.website, 200);
  const instagram = cleanLine(input.instagram, 80);
  const telegram = cleanLine(input.telegram, 80);
  const phone = cleanLine(input.phone, 20);
  const city = cleanLine(input.city, 40);
  const active = input.active !== false;
  if (nameFa.length < 2 || nameEn.length < 2) return { ok: false as const, error: "نام فارسی و انگلیسی فروشگاه را بنویس." };
  if (website && !/^https:\/\/\S+$/.test(website)) return { ok: false as const, error: "وب‌سایت باید با https:// شروع شود." };
  return { ok: true as const, nameFa, nameEn, description, website, instagram, telegram, phone, city, active };
}

export async function createShop(input: {
  slug?: unknown;
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  website?: unknown;
  instagram?: unknown;
  telegram?: unknown;
  phone?: unknown;
  city?: unknown;
}): Promise<ActionResult> {
  if (!(await requireSection("shops"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "اسلاگ فروشگاه فقط حرف کوچک، عدد و خط تیره باشد." };
  const fields = readShopFields({ ...input, active: true });
  if (!fields.ok) return fields;
  const [sameSlug, sameName, stored] = await Promise.all([
    db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).select("slug").first(),
    db.orm.aroma.CatalogShop.where((row) => row.nameFa.eq(fields.nameFa)).select("slug").first(),
    db.orm.aroma.CatalogPerfume.select("slug").limit(1).first(),
  ]);
  if (sameSlug || sameName) return { ok: false, error: "این فروشگاه قبلاً هست." };
  try {
    if (!stored) return { ok: false, error: "اول کاتالوگ اولیه را منتشر کن." };
    await db.orm.aroma.CatalogShop.create({
      slug,
      nameFa: fields.nameFa,
      nameEn: fields.nameEn,
      description: fields.description,
      website: fields.website,
      instagram: fields.instagram,
      telegram: fields.telegram,
      phone: fields.phone,
      city: fields.city,
      active: true,
      kind: "online",
      ingestChannel: "manual",
    });
    publish("shop");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "فروشگاه ذخیره نشد." };
  }
}

export async function updateShop(input: {
  slug?: unknown;
  nameFa?: unknown;
  nameEn?: unknown;
  description?: unknown;
  website?: unknown;
  instagram?: unknown;
  telegram?: unknown;
  phone?: unknown;
  city?: unknown;
  active?: unknown;
}): Promise<ActionResult> {
  if (!(await requireSection("shops"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug : "";
  const fields = readShopFields(input);
  if (!fields.ok) return fields;
  const [current, sameName] = await Promise.all([
    db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).select("slug", "nameFa").first(),
    db.orm.aroma.CatalogShop.where((row) => row.nameFa.eq(fields.nameFa)).select("slug").first(),
  ]);
  if (!current) return { ok: false, error: "این فروشگاه در فهرست نیست." };
  if (sameName && sameName.slug !== slug) return { ok: false, error: "فروشگاه دیگری با این نام فارسی هست." };
  try {
    await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).update({
      nameFa: fields.nameFa,
      nameEn: fields.nameEn,
      description: fields.description,
      website: fields.website,
      instagram: fields.instagram,
      telegram: fields.telegram,
      phone: fields.phone,
      city: fields.city,
      active: fields.active,
    });
    const renamed = current.nameFa !== fields.nameFa;
    if (renamed) {
      const rows = await db.orm.aroma.CatalogPerfume.all();
      const now = new Date().toISOString();
      for (const row of rows) {
        const perfume = JSON.parse(row.document) as Perfume;
        const matches = (offer: Perfume["shops"][number]) => offer.shopSlug === slug || (!offer.shopSlug && offer.shop === current.nameFa);
        if (!perfume.shops?.some(matches)) continue;
        perfume.shops = perfume.shops.map((offer) => (matches(offer) ? { ...offer, shop: fields.nameFa, shopSlug: slug } : offer));
        await db.orm.aroma.CatalogPerfume.where((item) => item.slug.eq(row.slug)).update({
          document: JSON.stringify(perfume),
          updatedAt: now,
        });
      }
    }
    publish(renamed ? "catalog" : "shop");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "فروشگاه ذخیره نشد." };
  }
}

export async function setShopActive(input: { slug?: unknown; active?: unknown }): Promise<ActionResult> {
  if (!(await requireSection("shops"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug : "";
  const active = input.active === true;
  const current = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).select("slug").first();
  if (!current) return { ok: false, error: "این فروشگاه در فهرست نیست." };
  try {
    await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).update({ active });
    publish("shop");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "وضعیت فروشگاه عوض نشد." };
  }
}

export async function setBrandPinned(input: { slug?: unknown; pinned?: unknown }): Promise<ActionResult> {
  if (!(await requireSection("brands"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug : "";
  const pinned = input.pinned === true;
  await loadCatalog();
  if (!allBrands().some((brand) => brand.slug === slug)) return { ok: false, error: "این برند در کاتالوگ نیست." };
  try {
    const current = await readBrandPins();
    const next = pinned ? [slug, ...current.filter((item) => item !== slug)] : current.filter((item) => item !== slug);
    await writeBrandPins(next);
    revalidatePath("/admin/brands");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "پین برند ذخیره نشد." };
  }
}

export async function setBrandActive(input: { slug?: unknown; active?: unknown }): Promise<ActionResult> {
  if (!(await requireSection("brands"))) return denied();
  const slug = typeof input.slug === "string" ? input.slug : "";
  const active = input.active === true;
  try {
    const current = await db.orm.aroma.CatalogBrand.where((row) => row.slug.eq(slug)).select("slug").first();
    if (!current) return { ok: false, error: "این برند در کاتالوگ نیست." };
    await db.orm.aroma.CatalogBrand.where((row) => row.slug.eq(slug)).update({ active });
    publish("brand");
    revalidatePath("/admin/brands");
    return { ok: true, slug };
  } catch (error) {
    console.error(error);
    return { ok: false, error: "وضعیت برند عوض نشد." };
  }
}
