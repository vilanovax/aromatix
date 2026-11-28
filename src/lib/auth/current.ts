import "server-only";
import { cache } from "react";
import { isAvatarId } from "@/lib/auth/avatars";
import { displayPhone } from "@/lib/auth/phone";
import type { PublicUser } from "@/lib/auth/public-user";
import {
  hashSessionToken,
  newSessionToken,
  sessionExpiryIso,
  writeSessionCookie,
} from "@/lib/auth/session";
import { loadSessionAccount } from "@/lib/auth/session-account";
import { db } from "@/prisma/db";

export type { PublicUser };

type UserRow = {
  id: number;
  name: string;
  avatarId: string;
  phone: string;
};

export function toPublic(user: UserRow): PublicUser {
  return {
    id: user.id,
    name: user.name,
    avatarId: isAvatarId(user.avatarId) ? user.avatarId : "ink",
    phone: displayPhone(user.phone),
  };
}

export const currentUser = cache(async function currentUser() {
  const account = await loadSessionAccount();
  if (!account) return null;
  return toPublic(account);
});

export async function openSession(userId: number) {
  const token = newSessionToken();
  await db.orm.aroma.Session.create({
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt: sessionExpiryIso(),
  });
  await writeSessionCookie(token);
}

export function isUniqueViolation(error: unknown) {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; current && depth < 6; depth += 1) {
    if (typeof current === "object" && "code" in current) parts.push(String(current.code));
    if (current instanceof Error) parts.push(current.message);
    current = typeof current === "object" && current && "cause" in current ? current.cause : null;
  }
  return parts.some((part) => part === "23505" || /unique/i.test(part));
}
