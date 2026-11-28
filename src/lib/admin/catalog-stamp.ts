import "server-only";
import { cache } from "react";
import { db } from "@/prisma/db";

export const CATALOG_INDEX_VERSION = 1;

export const readCatalogStamp = cache(async () => {
  const row = await db.orm.aroma.CatalogPerfume.aggregate((aggregate) => ({
    total: aggregate.count(),
    latest: aggregate.max("updatedAt"),
  }));
  return `${CATALOG_INDEX_VERSION}:${row.total}:${row.latest ?? ""}`;
});
