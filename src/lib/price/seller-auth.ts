import "server-only";

import { currentUser } from "@/lib/auth/current";
import { db } from "@/prisma/db";

export async function currentSellerShop() {
  const user = await currentUser();
  if (!user) return null;
  const shop = await db.orm.aroma.CatalogShop.where((row) => row.ownerUserId.eq(user.id))
    .where((row) => row.active.eq(true))
    .first();
  if (!shop) return null;
  return { user, shop };
}
