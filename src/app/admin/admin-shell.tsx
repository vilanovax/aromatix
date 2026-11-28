import { AdminLogoutButton } from "@/app/admin/admin-logout-button";
import { AdminMobileChrome } from "@/app/admin/admin-mobile-chrome";
import { AdminNavLink } from "@/app/admin/admin-nav-link";
import { ADMIN_SECTIONS, type AdminSection } from "@/lib/auth/sections";

const GROUP_ORDER = ["کار", "کاتالوگ", "حساب‌ها"] as const;

/** Server shell: children stay RSC; only nav active/prefetch/mobile/logout hydrate. */
export function AdminShell({
  name,
  sections,
  children,
}: {
  name: string;
  sections: readonly AdminSection[];
  children: React.ReactNode;
}) {
  const allowed = new Set(sections);
  const groups = GROUP_ORDER.map((label) => ({
    label,
    links: ADMIN_SECTIONS.filter((section) => section.group === label && allowed.has(section.id)),
  })).filter((group) => group.links.length > 0);

  return (
    <div className="vf min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <AdminMobileChrome name={name} sections={sections} />

      <div className="sticky top-0 z-10 hidden h-dvh p-3 lg:block">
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

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
    </div>
  );
}
