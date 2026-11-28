"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminLogoutButton } from "@/app/admin/admin-logout-button";
import { AdminNavLink } from "@/app/admin/admin-nav-link";
import { Button } from "@/components/ui/button";
import { ADMIN_SECTIONS, type AdminSection } from "@/lib/auth/sections";

const GROUP_ORDER = ["کار", "کاتالوگ", "حساب‌ها"] as const;

export function AdminMobileChrome({ name, sections }: { name: string; sections: readonly AdminSection[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const allowed = new Set(sections);
  const groups = GROUP_ORDER.map((label) => ({
    label,
    links: ADMIN_SECTIONS.filter((section) => section.group === label && allowed.has(section.id)),
  })).filter((group) => group.links.length > 0);

  return (
    <>
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background px-3 py-2 lg:hidden">
        <Button type="button" variant="outline" size="sm" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(true)}>
          منو
        </Button>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">سنتیا</p>
        <AdminLogoutButton />
      </header>

      {open ? (
        <div className="fixed inset-0 z-30 lg:hidden">
          <button type="button" aria-label="بستن منو" className="absolute inset-0 bg-background/70" onClick={() => setOpen(false)} />
          <div id="admin-menu" role="dialog" aria-modal="true" aria-label="منوی مدیریت" className="absolute inset-y-0 start-0 w-72 max-w-[85vw] p-3">
            <aside className="flex h-full w-full flex-col rounded-surface border border-border bg-card p-2">
              <div className="border-b border-border px-2.5 pb-3 pt-1">
                <p className="text-xs text-brand">سنتیا</p>
                <p className="text-base font-semibold">مدیریت</p>
              </div>
              <nav className="flex-1 space-y-3 overflow-y-auto py-1">
                {groups.map((group) => (
                  <div key={group.label} className="space-y-0.5">
                    <p className="px-2.5 pb-1 pt-2 text-[11px] font-medium text-muted-foreground">{group.label}</p>
                    {group.links.map((link) => (
                      <AdminNavLink
                        key={link.href}
                        href={link.href}
                        label={link.label}
                        section={link.id}
                        exact={link.href === "/admin"}
                        onNavigate={() => setOpen(false)}
                      />
                    ))}
                  </div>
                ))}
              </nav>
              <div className="border-t border-border px-2.5 pt-3">
                <p className="truncate text-sm text-muted-foreground">{name}</p>
                <AdminLogoutButton className="mt-1 -ms-2" />
              </div>
            </aside>
          </div>
        </div>
      ) : null}
    </>
  );
}
