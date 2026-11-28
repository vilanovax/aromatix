import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { firstSectionHref, parseAccess, type AdminSection } from "@/lib/auth/sections";
import { loadSessionAccount } from "@/lib/auth/session-account";

export type AdminIdentity = {
  id: number;
  name: string;
  sections: AdminSection[];
};

export const requireAdmin = cache(async function requireAdmin(): Promise<AdminIdentity | null> {
  const account = await loadSessionAccount();
  if (!account || account.role !== "admin") return null;
  return { id: account.id, name: account.name, sections: parseAccess(account.access) };
});

export async function requireSection(section: AdminSection) {
  const admin = await requireAdmin();
  if (!admin || !admin.sections.includes(section)) return null;
  return admin;
}

export async function guardSection(section: AdminSection) {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");
  if (!admin.sections.includes(section)) {
    const next = firstSectionHref(admin.sections);
    redirect(next ?? "/admin/login");
  }
  return admin;
}
