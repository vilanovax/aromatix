"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { revokeUserSessions, setUserActive, setUserRole, updateUserName } from "@/app/admin/user-actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Switch } from "@/components/ui/switch";
import { cn, faNum } from "@/lib/format";

export type ManagedUser = {
  id: number;
  name: string;
  phone: string;
  role: "admin" | "member";
  active: boolean;
  joined: string;
  joinedAt: number;
  sessions: number;
  self: boolean;
};

type SortId = "date" | "name";
type Direction = "asc" | "desc";

export function UserIndex({
  rows,
  canGrant,
  query = "",
  page = 1,
  pages = 1,
  filteredCount,
  sort = "date",
  direction = "desc",
}: {
  rows: ManagedUser[];
  canGrant: boolean;
  query?: string;
  page?: number;
  pages?: number;
  filteredCount: number;
  sort?: SortId;
  direction?: Direction;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draftQuery, setDraftQuery] = useState(query);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pending) return;
    setDraftQuery(query);
  }, [query, pending]);

  useEffect(() => {
    if (draftQuery === query) return;
    const handle = window.setTimeout(() => {
      navigate({ q: draftQuery, page: 1 });
    }, 250);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQuery, query]);

  function navigate(next: { q?: string; page?: number; sort?: SortId; dir?: Direction }) {
    const params = new URLSearchParams();
    const nextQuery = next.q ?? draftQuery;
    const nextSort = next.sort ?? sort;
    const nextDir = next.dir ?? direction;
    const nextPage = next.page ?? page;
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextSort !== "date") params.set("sort", nextSort);
    if (!(nextSort === "date" && nextDir === "desc") && !(nextSort === "name" && nextDir === "asc")) {
      params.set("dir", nextDir);
    } else if (nextSort === "name" && nextDir === "desc") {
      params.set("dir", nextDir);
    } else if (nextSort === "date" && nextDir === "asc") {
      params.set("dir", nextDir);
    }
    if (nextPage > 1) params.set("page", String(nextPage));
    const href = params.size > 0 ? `/admin/users?${params.toString()}` : "/admin/users";
    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  function chooseSort(next: SortId) {
    if (next === sort) {
      navigate({ sort: next, dir: direction === "asc" ? "desc" : "asc", page: 1 });
      return;
    }
    navigate({ sort: next, dir: next === "name" ? "asc" : "desc", page: 1 });
  }

  async function run(id: number, task: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setPendingId(id);
    setError(null);
    const result = await task();
    setPendingId(null);
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    router.refresh();
    return true;
  }

  return (
    <div className={cn("mt-5", pending && "opacity-80")}>
      <SearchInput value={draftQuery} onChange={setDraftQuery} placeholder="نام، شماره یا نقش" aria-label="جستجو در کاربران" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant={sort === "date" ? "default" : "outline"} onClick={() => chooseSort("date")}>
          تاریخ
        </Button>
        <Button type="button" size="sm" variant={sort === "name" ? "default" : "outline"} onClick={() => chooseSort("name")}>
          حروف
        </Button>
        <p className="text-sm text-muted-foreground">{sortHint(sort, direction)}</p>
        {query.trim() ? <p className="text-sm text-muted-foreground">{faNum(filteredCount)} نتیجه</p> : null}
      </div>
      {error ? (
        <Alert variant="destructive" className="mt-3">
          {error}
        </Alert>
      ) : null}
      {filteredCount === 0 ? (
        <EmptyState className="mt-4" title={query.trim() ? "با این عبارت حسابی نیست" : "حسابی نیست"} />
      ) : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-surface border border-border bg-card">
          {rows.map((row) => {
            const busy = pendingId === row.id;
            const editing = editingId === row.id;
            return (
              <li key={row.id} className="px-3.5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {editing ? (
                      <Input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="نام" />
                    ) : (
                      <p className={cn("truncate text-body font-medium", row.active ? "text-foreground" : "text-muted-foreground")}>{row.name}</p>
                    )}
                    <p className="mt-0.5 text-label text-muted-foreground">
                      <bdi dir="ltr">{row.phone}</bdi>
                      <span> · {row.joined}</span>
                      <span> · {row.sessions > 0 ? `${faNum(row.sessions)} نشست باز` : "نشست باز ندارد"}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={row.self ? "outline" : row.role === "admin" ? "brand" : "secondary"}>
                      {row.self ? "خودت" : row.role === "admin" ? "مدیر" : "عضو"}
                    </Badge>
                    {row.self ? null : (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{busy ? "…" : row.active ? "فعال" : "غیرفعال"}</span>
                        <Switch
                          checked={row.active}
                          disabled={busy}
                          aria-label={row.active ? "فعال" : "غیرفعال"}
                          onCheckedChange={(next) => {
                            if (next === row.active) return;
                            if (!next && !window.confirm(`«${row.name}» غیرفعال شود؟ دیگر وارد نمی‌شود و نشست‌هایش بسته می‌شود.`)) return;
                            void run(row.id, () => setUserActive(row.id, next));
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {editing ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy || draft.trim() === row.name}
                        onClick={() => {
                          void run(row.id, () => updateUserName(row.id, draft)).then((ok) => {
                            if (ok) setEditingId(null);
                          });
                        }}
                      >
                        ذخیره
                      </Button>
                      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setEditingId(null)}>
                        انصراف
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setEditingId(row.id);
                        setDraft(row.name);
                        setError(null);
                      }}
                    >
                      ویرایش
                    </Button>
                  )}
                  {row.self || !canGrant ? null : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy || editing}
                      onClick={() => {
                        const next = row.role === "admin" ? "member" : "admin";
                        const ask = next === "member" ? `«${row.name}» دیگر مدیر نباشد؟` : `«${row.name}» مدیر کامل شود؟`;
                        if (!window.confirm(ask)) return;
                        void run(row.id, () => setUserRole(row.id, next));
                      }}
                    >
                      {row.role === "admin" ? "عضو کن" : "مدیر کن"}
                    </Button>
                  )}
                  {row.self || row.sessions === 0 ? null : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy || editing}
                      onClick={() => {
                        if (!window.confirm(`نشست‌های «${row.name}» بسته شود؟`)) return;
                        void run(row.id, () => revokeUserSessions(row.id));
                      }}
                    >
                      بستن نشست‌ها
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-label text-muted-foreground">
            صفحه {faNum(page)} از {faNum(pages)}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Button type="button" variant="outline" size="md" onClick={() => navigate({ page: page - 1 })}>
                قبلی
              </Button>
            ) : null}
            {page < pages ? (
              <Button type="button" variant="outline" size="md" onClick={() => navigate({ page: page + 1 })}>
                بعدی
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function sortHint(sort: SortId, direction: Direction) {
  if (sort === "name") return direction === "asc" ? "از الف" : "از ی";
  return direction === "desc" ? "جدیدتر بالا" : "قدیمی‌تر بالا";
}
