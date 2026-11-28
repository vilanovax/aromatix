import "server-only";
import { cache } from "react";
import { db } from "@/prisma/db";
import {
  clearSessionCookie,
  hashSessionToken,
  readSessionToken,
} from "@/lib/auth/session";

export type SessionAccount = {
  id: number;
  name: string;
  avatarId: string;
  phone: string;
  active: boolean;
  role: string;
  access: string | null;
};

function expired(expiresAt: string) {
  const time = Date.parse(expiresAt);
  return Number.isNaN(time) || time <= Date.now();
}

/** One session + user round-trip shared by currentUser and requireAdmin. */
export const loadSessionAccount = cache(async (): Promise<SessionAccount | null> => {
  const token = await readSessionToken();
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const session = await db.orm.aroma.Session.where((row) => row.tokenHash.eq(tokenHash)).first();
  if (!session || expired(session.expiresAt)) {
    if (session) await db.orm.aroma.Session.where((row) => row.id.eq(session.id)).delete();
    await clearSessionCookie();
    return null;
  }

  const user = await db.orm.aroma.User.where((row) => row.id.eq(session.userId))
    .select("id", "name", "avatarId", "phone", "active", "role", "access")
    .first();
  if (!user || !user.active) {
    await db.orm.aroma.Session.where((row) => row.id.eq(session.id)).delete();
    await clearSessionCookie();
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    avatarId: user.avatarId,
    phone: user.phone,
    active: user.active,
    role: user.role,
    access: user.access ?? null,
  };
});
