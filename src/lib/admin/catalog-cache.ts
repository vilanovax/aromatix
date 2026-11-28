import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { ADMIN_CATALOG_TAG, bustAdminDataCaches } from "@/lib/admin/data-cache";
import { CATALOG_INDEX_VERSION, readCatalogStamp } from "@/lib/admin/catalog-stamp";
import {
  clearAdminCatalogSnapshot,
  readAdminCatalogSnapshot,
  writeAdminCatalogSnapshot,
} from "@/lib/admin/catalog-snapshot";
import type { IssuePerfume } from "@/lib/admin/health";
import { catalogImage } from "@/lib/perfume-images";
import type { Accord, OfferStock } from "@/lib/types";
import { db } from "@/prisma/db";

export type AdminPerfume = IssuePerfume & {
  nameEn: string;
  brand: string;
  accords: Accord[];
  seasons: string[];
  occasions: string[];
  marketGender: string;
  concentration: string | null;
};

export type AdminBrand = { slug: string; nameFa: string };

export type AdminCatalog =
  | { store: "offline" | "empty" }
  | { store: "ready"; perfumes: AdminPerfume[]; brands: AdminBrand[] };

type ReadyCatalog = Extract<AdminCatalog, { store: "ready" }>;

let memory: { stamp: string; catalog: ReadyCatalog } | null = null;
let flight: { stamp: string; promise: Promise<AdminCatalog> } | null = null;

export function invalidateAdminCatalogMemory() {
  memory = null;
  flight = null;
  bustAdminDataCaches();
  void import("@/lib/admin/issue-index").then((module) => module.invalidateIssueIndexMemory());
  void import("@/lib/admin/overview").then((module) => module.invalidateOverviewDeskMemory());
}

/** Rebuild slim catalog + persist to AppSetting (called after mutations). */
export async function warmAdminCatalog(): Promise<ReadyCatalog | { store: "empty" } | null> {
  invalidateAdminCatalogMemory();
  let stamp = "";
  try {
    stamp = await readCatalogStamp();
  } catch (error) {
    console.error(error);
    return null;
  }
  if (stamp.startsWith(`${CATALOG_INDEX_VERSION}:0:`)) {
    await clearAdminCatalogSnapshot();
    return { store: "empty" };
  }
  const catalog = await buildCatalog();
  if (catalog.store !== "ready") {
    await clearAdminCatalogSnapshot();
    return { store: "empty" };
  }
  await writeAdminCatalogSnapshot({ stamp, brands: catalog.brands, perfumes: catalog.perfumes });
  memory = { stamp, catalog };
  return catalog;
}

/** Cross-request cache. Safe to call from other unstable_cache callbacks. */
export const readCachedAdminCatalog = unstable_cache(
  async (stamp: string): Promise<ReadyCatalog | { store: "empty" }> => {
    const fromDb = await readAdminCatalogSnapshot(stamp);
    if (fromDb) return { store: "ready", brands: fromDb.brands, perfumes: fromDb.perfumes };
    const catalog = await buildCatalog();
    if (catalog.store === "ready") {
      void writeAdminCatalogSnapshot({ stamp, brands: catalog.brands, perfumes: catalog.perfumes });
      return catalog;
    }
    return { store: "empty" };
  },
  ["admin-catalog-by-stamp"],
  { tags: [ADMIN_CATALOG_TAG], revalidate: 300 },
);

export const loadAdminCatalog = cache(async (): Promise<AdminCatalog> => {
  let stamp = "";
  try {
    stamp = await readCatalogStamp();
  } catch (error) {
    console.error(error);
    return { store: "offline" };
  }
  if (stamp.startsWith(`${CATALOG_INDEX_VERSION}:0:`)) return { store: "empty" };
  if (memory?.stamp === stamp) return memory.catalog;
  if (!flight || flight.stamp !== stamp) {
    const flightStamp = stamp;
    const promise = resolveCatalog(flightStamp)
      .then((catalog) => {
        if (catalog.store === "ready") memory = { stamp: flightStamp, catalog };
        return catalog;
      })
      .finally(() => {
        if (flight?.promise === promise) flight = null;
      });
    flight = { stamp: flightStamp, promise };
  }
  return flight.promise;
});

async function resolveCatalog(stamp: string): Promise<AdminCatalog> {
  const fromDb = await readAdminCatalogSnapshot(stamp);
  if (fromDb) return { store: "ready", brands: fromDb.brands, perfumes: fromDb.perfumes };
  return readCachedAdminCatalog(stamp);
}

async function buildCatalog(): Promise<AdminCatalog> {
  const [brands, rows] = await Promise.all([
    db.orm.aroma.CatalogBrand.select("slug", "nameFa").orderBy((row) => row.nameFa.asc()).all(),
    db.orm.aroma.CatalogPerfume.select("slug", "nameFa", "nameEn", "brandSlug", "document").all(),
  ]);
  if (rows.length === 0) return { store: "empty" };
  const brandName = new Map(brands.map((brand) => [brand.slug, brand.nameFa]));
  const perfumes = rows.flatMap((row) => {
    const perfume = slimPerfume(row.document, brandName.get(row.brandSlug) ?? "", row.slug, row.nameFa, row.nameEn);
    return perfume ? [perfume] : [];
  });
  return { store: "ready", perfumes, brands };
}

function slimPerfume(document: string, brand: string, slug: string, nameFa: string, nameEn: string): AdminPerfume | null {
  try {
    const value = JSON.parse(document) as {
      image?: string;
      longevity?: unknown;
      sillage?: unknown;
      confidence?: unknown;
      similar?: unknown;
      priceMin?: unknown;
      priceMax?: unknown;
      shops?: unknown;
      accords?: unknown;
      brand?: string;
      seasons?: unknown;
      occasions?: unknown;
      marketGender?: unknown;
      concentration?: unknown;
    };
    if (!value || typeof value !== "object" || !Array.isArray(value.shops)) return null;
    const image = catalogImage(slug, value.image);
    return {
      slug,
      nameFa,
      nameEn,
      brand: brand || value.brand || "",
      ...(image ? { image } : {}),
      longevity: typeof value.longevity === "number" ? value.longevity : null,
      sillage: typeof value.sillage === "number" ? value.sillage : null,
      confidence: typeof value.confidence === "number" ? value.confidence : Number.NaN,
      similar: Array.isArray(value.similar) ? value.similar.filter((item): item is string => typeof item === "string") : [],
      priceMin: typeof value.priceMin === "number" ? value.priceMin : null,
      priceMax: typeof value.priceMax === "number" ? value.priceMax : null,
      shops: slimShops(value.shops),
      accords: slimAccords(value.accords),
      seasons: stringList(value.seasons),
      occasions: stringList(value.occasions),
      marketGender: typeof value.marketGender === "string" && value.marketGender ? value.marketGender : "مشترک",
      concentration: typeof value.concentration === "string" && value.concentration ? value.concentration : null,
    };
  } catch {
    return null;
  }
}

function slimShops(shops: unknown[]): IssuePerfume["shops"][number][] {
  return shops.flatMap((shop) => {
    if (!shop || typeof shop !== "object") return [];
    const row = shop as { shop?: unknown; price?: unknown; stock?: unknown; stockConfirmed?: unknown; checkedAt?: unknown };
    const stock: OfferStock | undefined =
      row.stock === "in_stock" || row.stock === "out_of_stock" || row.stock === "unknown" ? row.stock : undefined;
    return [
      {
        shop: typeof row.shop === "string" ? row.shop : "",
        price: typeof row.price === "number" ? row.price : 0,
        stock,
        stockConfirmed: row.stockConfirmed === true,
        ...(typeof row.checkedAt === "string" ? { checkedAt: row.checkedAt } : {}),
      },
    ];
  });
}

function slimAccords(accords: unknown): Accord[] {
  if (!Array.isArray(accords)) return [];
  return accords.flatMap((accord) => {
    if (!accord || typeof accord !== "object") return [];
    const row = accord as { name?: unknown; color?: unknown; strength?: unknown };
    if (typeof row.name !== "string" || typeof row.color !== "string") return [];
    return [{ name: row.name, color: row.color, strength: typeof row.strength === "number" ? row.strength : 0 }];
  });
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}
