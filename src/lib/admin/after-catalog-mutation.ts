import "server-only";
import { invalidateAdminCatalogMemory } from "@/lib/admin/catalog-cache";
import { invalidateCatalogMemory } from "@/lib/catalog-server";

/** Drop in-process + data caches and refresh durable catalog snapshots. */
export function afterCatalogMutation() {
  invalidateCatalogMemory();
  invalidateAdminCatalogMemory();
  void warmSnapshots().catch((error) => console.error(error));
}

async function warmSnapshots() {
  const { warmSiteCatalog } = await import("@/lib/catalog-server");
  await warmSiteCatalog();
  const { warmAdminCatalog } = await import("@/lib/admin/catalog-cache");
  await warmAdminCatalog();
  const { warmIssueIndex } = await import("@/lib/admin/issue-index");
  await warmIssueIndex();
}
