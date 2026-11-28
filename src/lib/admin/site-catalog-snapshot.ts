import "server-only";
import type { CatalogSnapshot } from "@/lib/catalog";
import { db } from "@/prisma/db";

export const SITE_CATALOG_SNAPSHOT_KEY = "site.catalog";

export type SiteCatalogSnapshotPayload = {
  stamp: string;
  snapshot: CatalogSnapshot;
};

export async function readSiteCatalogSnapshot(stamp: string): Promise<CatalogSnapshot | null> {
  try {
    const row = await db.orm.aroma.AppSetting.where((item) => item.key.eq(SITE_CATALOG_SNAPSHOT_KEY)).select("value").first();
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as unknown;
    if (!isPayload(parsed) || parsed.stamp !== stamp) return null;
    return parsed.snapshot;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function writeSiteCatalogSnapshot(stamp: string, snapshot: CatalogSnapshot): Promise<void> {
  const value = JSON.stringify({ stamp, snapshot } satisfies SiteCatalogSnapshotPayload);
  try {
    const existing = await db.orm.aroma.AppSetting.where((row) => row.key.eq(SITE_CATALOG_SNAPSHOT_KEY)).select("key").first();
    if (existing) {
      await db.orm.aroma.AppSetting.where((row) => row.key.eq(SITE_CATALOG_SNAPSHOT_KEY)).update({ value });
      return;
    }
    await db.orm.aroma.AppSetting.create({ key: SITE_CATALOG_SNAPSHOT_KEY, value });
  } catch (error) {
    console.error(error);
  }
}

export async function clearSiteCatalogSnapshot(): Promise<void> {
  try {
    await db.orm.aroma.AppSetting.where((row) => row.key.eq(SITE_CATALOG_SNAPSHOT_KEY)).delete();
  } catch (error) {
    console.error(error);
  }
}

function isPayload(value: unknown): value is SiteCatalogSnapshotPayload {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  if (typeof row.stamp !== "string" || !row.snapshot || typeof row.snapshot !== "object") return false;
  const snapshot = row.snapshot as Record<string, unknown>;
  return Array.isArray(snapshot.perfumes) && Array.isArray(snapshot.brands) && Array.isArray(snapshot.shops);
}
