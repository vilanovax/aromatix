import "server-only";
import type { AdminBrand, AdminPerfume } from "@/lib/admin/catalog-cache";
import { db } from "@/prisma/db";

export const ADMIN_CATALOG_SNAPSHOT_KEY = "admin.catalogSlim";

export type AdminCatalogSnapshotPayload = {
  stamp: string;
  brands: AdminBrand[];
  perfumes: AdminPerfume[];
};

export async function readAdminCatalogSnapshot(stamp: string): Promise<AdminCatalogSnapshotPayload | null> {
  try {
    const row = await db.orm.aroma.AppSetting.where((item) => item.key.eq(ADMIN_CATALOG_SNAPSHOT_KEY)).select("value").first();
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as unknown;
    if (!isPayload(parsed) || parsed.stamp !== stamp) return null;
    return parsed;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function writeAdminCatalogSnapshot(payload: AdminCatalogSnapshotPayload): Promise<void> {
  const value = JSON.stringify({
    stamp: payload.stamp,
    brands: payload.brands,
    perfumes: payload.perfumes,
  } satisfies AdminCatalogSnapshotPayload);
  try {
    const existing = await db.orm.aroma.AppSetting.where((row) => row.key.eq(ADMIN_CATALOG_SNAPSHOT_KEY)).select("key").first();
    if (existing) {
      await db.orm.aroma.AppSetting.where((row) => row.key.eq(ADMIN_CATALOG_SNAPSHOT_KEY)).update({ value });
      return;
    }
    await db.orm.aroma.AppSetting.create({ key: ADMIN_CATALOG_SNAPSHOT_KEY, value });
  } catch (error) {
    console.error(error);
  }
}

export async function clearAdminCatalogSnapshot(): Promise<void> {
  try {
    await db.orm.aroma.AppSetting.where((row) => row.key.eq(ADMIN_CATALOG_SNAPSHOT_KEY)).delete();
  } catch (error) {
    console.error(error);
  }
}

function isPayload(value: unknown): value is AdminCatalogSnapshotPayload {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.stamp === "string" && Array.isArray(row.brands) && Array.isArray(row.perfumes);
}
