import "server-only";
import { cache } from "react";
import { blankPerfume } from "@/lib/admin/blank-perfume";
import type {
  PerfumeFormBrand,
  PerfumeFormOption,
  PerfumeFormPeer,
} from "@/lib/admin/perfume-form-types";
import { catalogImage } from "@/lib/perfume-images";
import { referenceList } from "@/lib/references";
import { attachRemindsOf } from "@/lib/reminds-of";
import type { Perfume } from "@/lib/types";
import { db } from "@/prisma/db";

export type { PerfumeFormBrand, PerfumeFormOption, PerfumeFormPeer } from "@/lib/admin/perfume-form-types";

export type PerfumeFormContext =
  | { store: "offline" | "empty" }
  | {
      store: "ready";
      brands: PerfumeFormBrand[];
      others: PerfumeFormPeer[];
      inspirations: PerfumeFormOption[];
      perfume: Perfume | null;
    };

export const loadPerfumeFormContext = cache(async (slug?: string): Promise<PerfumeFormContext> => {
  try {
    const [brandRows, perfumeCount, target] = await Promise.all([
      db.orm.aroma.CatalogBrand.select("slug", "nameFa", "active").orderBy((row) => row.nameFa.asc()).all(),
      db.orm.aroma.CatalogPerfume.aggregate((aggregate) => ({ total: aggregate.count() })),
      slug
        ? db.orm.aroma.CatalogPerfume.where((row) => row.slug.eq(slug))
            .select("slug", "nameFa", "nameEn", "brandSlug", "document")
            .first()
        : Promise.resolve(null),
    ]);
    if (brandRows.length === 0 || perfumeCount.total === 0) return { store: "empty" };

    const brandName = new Map(brandRows.map((brand) => [brand.slug, brand.nameFa]));
    const brands: PerfumeFormBrand[] = brandRows.map((brand) => ({
      slug: brand.slug,
      nameFa: brand.nameFa,
      active: brand.active,
    }));
    const inspirations = inspirationOptions();

    if (!slug) {
      const brand = brands.find((item) => item.active) ?? brands[0];
      if (!brand) return { store: "empty" };
      return {
        store: "ready",
        brands,
        others: [],
        inspirations,
        perfume: blankPerfume(brand.nameFa),
      };
    }

    if (!target) {
      return { store: "ready", brands, others: [], inspirations, perfume: null };
    }
    const perfume = perfumeFromDocument(
      target.document,
      brandName.get(target.brandSlug) ?? "",
      target.slug,
      target.nameFa,
      target.nameEn,
    );
    const similar = perfume?.similar ?? [];
    const others = similar.length > 0 ? await loadPeersBySlug(similar, brandName) : [];
    return { store: "ready", brands, others, inspirations, perfume };
  } catch (error) {
    console.error(error);
    return { store: "offline" };
  }
});

export const loadPerfumeAdminTitle = cache(async (slug: string) => {
  try {
    const row = await db.orm.aroma.CatalogPerfume.where((item) => item.slug.eq(slug)).select("nameFa").first();
    return row?.nameFa ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
});

async function loadPeersBySlug(slugs: string[], brandName: Map<string, string>): Promise<PerfumeFormPeer[]> {
  const unique = [...new Set(slugs.filter(Boolean))].slice(0, 40);
  if (unique.length === 0) return [];
  const rows = await db.orm.aroma.CatalogPerfume.where((row) => row.slug.in(unique))
    .select("slug", "nameFa", "brandSlug")
    .all();
  const order = new Map(unique.map((slug, index) => [slug, index]));
  return rows
    .map((row) => ({
      slug: row.slug,
      nameFa: row.nameFa,
      brand: brandName.get(row.brandSlug) ?? "",
    }))
    .sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
}

function inspirationOptions(): PerfumeFormOption[] {
  return referenceList().map((item) => ({
    value: item.id,
    label: item.nameFa,
    haystack: fold(`${item.nameFa} ${item.nameEn} ${item.aliases.join(" ")}`),
  }));
}

function perfumeFromDocument(
  document: string,
  brandName: string,
  slug: string,
  nameFa: string,
  nameEn: string,
): Perfume | null {
  try {
    const value = JSON.parse(document) as Perfume;
    if (!value || typeof value !== "object" || !Array.isArray(value.accords) || !Array.isArray(value.shops)) {
      return null;
    }
    const image = catalogImage(slug, value.image);
    return attachRemindsOf({
      ...value,
      slug,
      nameFa,
      nameEn,
      brand: brandName,
      ...(image ? { image } : {}),
    });
  } catch {
    return null;
  }
}

function fold(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
