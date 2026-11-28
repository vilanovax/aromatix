import type { Metadata } from "next";
import { UserIndex, type ManagedUser } from "@/app/admin/user-index";
import { formatCheckedOn } from "@/lib/admin/health";
import { guardSection } from "@/lib/auth/admin";
import { displayPhone } from "@/lib/auth/phone";
import { faNum } from "@/lib/format";
import { db } from "@/prisma/db";

export const metadata: Metadata = { title: "کاربران · مدیریت سنتیا" };

const PAGE_SIZE = 40;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string; dir?: string }>;
}) {
  const admin = await guardSection("users");
  const params = await searchParams;
  const desk = await loadUsersDesk(admin.id, params);

  return (
    <div>
      <h1 className="text-headline font-bold">کاربران</h1>
      <p className="mt-2 text-body text-muted-foreground">
        {faNum(desk.total)} حساب، {faNum(desk.admins)} مدیر
        {desk.inactive > 0 ? `، ${faNum(desk.inactive)} غیرفعال` : ""}
      </p>
      <UserIndex
        rows={desk.rows}
        canGrant={admin.sections.includes("settings")}
        query={desk.query}
        page={desk.page}
        pages={desk.pages}
        filteredCount={desk.filteredCount}
        sort={desk.sort}
        direction={desk.direction}
      />
    </div>
  );
}

async function loadUsersDesk(
  selfId: number,
  params: { q?: string; page?: string; sort?: string; dir?: string },
) {
  const now = new Date().toISOString();
  const [users, sessions] = await Promise.all([
    db.orm.aroma.User.select("id", "name", "phone", "role", "active", "createdAt").all(),
    db.orm.aroma.Session.where((row) => row.expiresAt.gt(now)).select("userId").all(),
  ]);
  const open = new Map<number, number>();
  for (const session of sessions) open.set(session.userId, (open.get(session.userId) ?? 0) + 1);

  const all: ManagedUser[] = users
    .map((user) => ({
      id: user.id,
      name: user.name,
      phone: displayPhone(user.phone),
      role: user.role as "admin" | "member",
      active: user.active,
      joined: formatJoined(user.createdAt),
      joinedAt: joinedTime(user.createdAt),
      sessions: open.get(user.id) ?? 0,
      self: user.id === selfId,
    }))
    .sort((a, b) => Number(b.self) - Number(a.self) || b.id - a.id);

  const query = typeof params.q === "string" ? params.q : "";
  const needle = query.trim().toLowerCase();
  const sort = params.sort === "name" ? "name" : "date";
  const direction = params.dir === "asc" ? "asc" : params.dir === "desc" ? "desc" : sort === "name" ? "asc" : "desc";

  const filtered = needle
    ? all.filter((row) =>
        [row.name, row.phone, row.role === "admin" ? "مدیر" : "عضو", row.active ? "فعال" : "غیرفعال"].some((value) =>
          value.toLowerCase().includes(needle),
        ),
      )
    : all;

  filtered.sort((a, b) => {
    if (a.self !== b.self) return Number(b.self) - Number(a.self);
    const factor = direction === "asc" ? 1 : -1;
    if (sort === "name") {
      const byName = a.name.localeCompare(b.name, "fa");
      if (byName !== 0) return byName * factor;
      return b.joinedAt - a.joinedAt;
    }
    const byDate = a.joinedAt - b.joinedAt;
    if (byDate !== 0) return byDate * factor;
    return a.name.localeCompare(b.name, "fa");
  });

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const parsed = Number(params.page);
  const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
  const start = (page - 1) * PAGE_SIZE;

  return {
    rows: filtered.slice(start, start + PAGE_SIZE),
    total: all.length,
    filteredCount: filtered.length,
    admins: all.filter((row) => row.role === "admin").length,
    inactive: all.filter((row) => !row.active).length,
    query,
    page,
    pages,
    sort: sort as "date" | "name",
    direction: direction as "asc" | "desc",
  };
}

function formatJoined(value: string) {
  const time = joinedTime(value);
  if (time === 0) return "تاریخ نامشخص";
  return formatCheckedOn(new Date(time));
}

function joinedTime(value: string) {
  const time = Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
}
