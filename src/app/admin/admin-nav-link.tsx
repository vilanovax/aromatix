"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Flag,
  LayoutDashboard,
  Settings,
  Sparkles,
  Store,
  Tag,
  Users,
} from "lucide-react";
import type { AdminSection } from "@/lib/auth/sections";
import { cn } from "@/lib/utils";

const ICONS = {
  overview: LayoutDashboard,
  reports: BarChart3,
  corrections: Flag,
  perfumes: Sparkles,
  brands: Tag,
  shops: Store,
  learn: BookOpen,
  users: Users,
  settings: Settings,
} as const;

export function AdminNavLink({
  href,
  label,
  section,
  exact = false,
  onNavigate,
}: {
  href: string;
  label: string;
  section: AdminSection;
  exact?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const active = exact ? pathname === href : pathname.startsWith(href);
  const Icon = ICONS[section];

  return (
    <Link
      href={href}
      prefetch
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      onMouseEnter={() => router.prefetch(href)}
      onFocus={() => router.prefetch(href)}
      className={cn(
        "flex min-h-11 items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
        active ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={active ? 2 : 1.5} />
      <span className="truncate">{label}</span>
    </Link>
  );
}
