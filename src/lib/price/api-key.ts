import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { db } from "@/prisma/db";

export function hashApiToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function mintApiToken() {
  return `aro_${randomBytes(24).toString("base64url")}`;
}

export async function createSellerApiKey(sellerSlug: string, label = "") {
  const token = mintApiToken();
  const row = await db.orm.aroma.SellerApiKey.create({
    sellerSlug,
    tokenHash: hashApiToken(token),
    label: label.trim(),
  });
  return { id: row.id, token, label: row.label, createdAt: row.createdAt };
}

export async function revokeSellerApiKey(id: number) {
  const now = new Date().toISOString();
  await db.orm.aroma.SellerApiKey.where((row) => row.id.eq(id)).update({ revokedAt: now });
}

export async function resolveSellerFromApiKey(header: string | null): Promise<{ sellerSlug: string } | null> {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token) return null;
  const tokenHash = hashApiToken(token);
  const row = await db.orm.aroma.SellerApiKey.where((item) => item.tokenHash.eq(tokenHash)).first();
  if (!row || row.revokedAt) return null;
  const shop = await db.orm.aroma.CatalogShop.where((item) => item.slug.eq(row.sellerSlug)).first();
  if (!shop || !shop.active) return null;
  return { sellerSlug: shop.slug };
}

export async function listSellerApiKeys(sellerSlug: string) {
  return db.orm.aroma.SellerApiKey.where((row) => row.sellerSlug.eq(sellerSlug))
    .orderBy((row) => row.createdAt.desc())
    .all();
}
