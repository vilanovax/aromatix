import "server-only";
import { revalidateTag } from "next/cache";

export const ADMIN_CATALOG_TAG = "admin-catalog";
export const ISSUE_INDEX_TAG = "admin-issues";
export const SITE_CATALOG_TAG = "site-catalog";

/** Drop Next data-cache entries that back admin/site catalog reads. */
export function bustAdminDataCaches() {
  revalidateTag(ADMIN_CATALOG_TAG, "max");
  revalidateTag(ISSUE_INDEX_TAG, "max");
  revalidateTag(SITE_CATALOG_TAG, "max");
}
