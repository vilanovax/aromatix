import "server-only";
import { cache } from "react";
import { catalogImage } from "@/lib/perfume-images";
import { attachRemindsOf } from "@/lib/reminds-of";
import type { Perfume } from "@/lib/types";
import { db } from "@/prisma/db";

/** Load one perfume from DB without installing the full catalog. */
export const loadPerfumeBySlug = cache(async (slug: string): Promise<Perfume | null> => {
  try {
    const row = await db.orm.aroma.CatalogPerfume.where((item) => item.slug.eq(slug))
      .select("slug", "nameFa", "nameEn", "brandSlug", "document")
      .first();
    if (!row) return null;
    const brand = await db.orm.aroma.CatalogBrand.where((item) => item.slug.eq(row.brandSlug))
      .select("nameFa", "active")
      .first();
    if (!brand?.active) return null;
    return perfumeFromDocument(row.document, brand.nameFa, row.slug, row.nameFa, row.nameEn);
  } catch (error) {
    console.error(error);
    return null;
  }
});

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
