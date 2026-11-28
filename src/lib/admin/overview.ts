import "server-only";
import { cache } from "react";
import { loadAdminCatalog } from "@/lib/admin/catalog-cache";
import { CATALOG_INDEX_VERSION, readCatalogStamp } from "@/lib/admin/catalog-stamp";
import { loadIssueIndex } from "@/lib/admin/issue-index";
import { ISSUE_KINDS, type IssueKind, type IssuePart } from "@/lib/admin/health";
import { loginWindowStart } from "@/lib/auth/limits";
import { fa } from "@/lib/utils";
import { db } from "@/prisma/db";

const STATS_TTL_MS = 30_000;
const QUEUE_ROWS = 3;

export type OverviewRow = {
  slug: string;
  nameFa: string;
  brand: string;
  detail: string;
  href: string;
};

export type OverviewDesk =
  | { store: "offline" | "empty" }
  | {
      store: "ready";
      perfumeCount: number;
      openPerfumes: number;
      kinds: { id: IssueKind; label: string; count: number }[];
    };

export type OverviewQueue = {
  kind: IssueKind;
  cols: 2 | 3;
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  kinds: { id: IssueKind; label: string; count: number }[];
  rows: OverviewRow[];
};

export type OverviewStats = {
  users: number;
  weekUsers: number;
  sessions: number;
  failedLogins: number;
};

type ReadyDesk = Extract<OverviewDesk, { store: "ready" }>;

type KindBucket = {
  slug: string;
  nameFa: string;
  brand: string;
  part: IssuePart;
  details: string[];
};

let indexCache: { stamp: string; desk: ReadyDesk } | null = null;
let indexFlight: { stamp: string; promise: Promise<OverviewDesk> } | null = null;
let kindCache: { stamp: string; grouped: Map<IssueKind, Map<string, KindBucket>> } | null = null;
let statsCache: { at: number; value: OverviewStats } | null = null;

export const loadOverviewDesk = cache(async (): Promise<OverviewDesk> => {
  let stamp = "";
  try {
    stamp = await readCatalogStamp();
  } catch (error) {
    console.error(error);
    return { store: "offline" };
  }
  if (stamp.startsWith(`${CATALOG_INDEX_VERSION}:0:`)) return { store: "empty" };
  if (indexCache?.stamp === stamp) return indexCache.desk;
  if (!indexFlight || indexFlight.stamp !== stamp) {
    const flightStamp = stamp;
    const promise = buildDesk(flightStamp)
      .then((desk) => {
        if (desk.store === "ready") indexCache = { stamp: flightStamp, desk };
        return desk;
      })
      .finally(() => {
        if (indexFlight?.promise === promise) indexFlight = null;
      });
    indexFlight = { stamp: flightStamp, promise };
  }
  return indexFlight.promise;
});

export const loadOverviewQueue = cache(
  async (requestedKind?: string, requestedPage?: string, requestedCols?: string): Promise<OverviewQueue | null> => {
    const desk = await loadOverviewDesk();
    if (desk.store !== "ready" || desk.kinds.length === 0) return null;

    const fallback = [...desk.kinds].sort((a, b) => b.count - a.count)[0]?.id;
    const kind = desk.kinds.some((item) => item.id === requestedKind) ? (requestedKind as IssueKind) : fallback;
    if (!kind) return null;

    const cols: 2 | 3 = requestedCols === "2" ? 2 : 3;
    const all = await rowsForKind(kind);
    const pageSize = cols * QUEUE_ROWS;
    const pages = Math.max(1, Math.ceil(all.length / pageSize));
    const parsed = Number(requestedPage);
    const page = Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, pages) : 1;
    const start = (page - 1) * pageSize;
    const rows = all.slice(start, start + pageSize);

    return {
      kinds: desk.kinds,
      kind,
      cols,
      page,
      pages,
      total: all.length,
      from: all.length === 0 ? 0 : start + 1,
      to: start + rows.length,
      rows,
    };
  },
);

export const loadOverviewStats = cache(async (): Promise<OverviewStats | null> => {
  if (statsCache && Date.now() - statsCache.at < STATS_TTL_MS) return statsCache.value;
  try {
    const now = new Date().toISOString();
    const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const since = loginWindowStart();
    const [users, weekUsers, sessions, failedLogins] = await Promise.all([
      db.orm.aroma.User.aggregate((aggregate) => ({ total: aggregate.count() })),
      db.orm.aroma.User.where((row) => row.createdAt.gte(week)).aggregate((aggregate) => ({ total: aggregate.count() })),
      db.orm.aroma.Session.where((row) => row.expiresAt.gt(now)).aggregate((aggregate) => ({ total: aggregate.count() })),
      db.orm.aroma.LoginAttempt.where((row) => row.createdAt.gte(since)).aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const value = {
      users: users.total,
      weekUsers: weekUsers.total,
      sessions: sessions.total,
      failedLogins: failedLogins.total,
    };
    statsCache = { at: Date.now(), value };
    return value;
  } catch (error) {
    console.error(error);
    return statsCache?.value ?? null;
  }
});

async function buildDesk(stamp: string): Promise<OverviewDesk> {
  const [catalog, index, grouped] = await Promise.all([loadAdminCatalog(), loadIssueIndex(), loadGrouped(stamp)]);
  if (catalog.store !== "ready") return { store: catalog.store };
  if (index.store !== "ready" || !grouped) return { store: index.store === "offline" ? "offline" : "empty" };

  const kinds = ISSUE_KINDS.flatMap((kind) => {
    const bucket = grouped.get(kind.id);
    if (!bucket || bucket.size === 0) return [];
    return [{ id: kind.id, label: kind.label, count: bucket.size }];
  });

  return {
    store: "ready",
    perfumeCount: catalog.perfumes.length,
    openPerfumes: index.openPerfumes,
    kinds,
  };
}

async function rowsForKind(kind: IssueKind): Promise<OverviewRow[]> {
  const stamp = await readCatalogStamp();
  const grouped = await loadGrouped(stamp);
  const bucket = grouped?.get(kind);
  if (!bucket || bucket.size === 0) return [];
  return [...bucket.values()]
    .sort((a, b) => a.nameFa.localeCompare(b.nameFa, "fa") || a.slug.localeCompare(b.slug))
    .map((row) => ({
      slug: row.slug,
      nameFa: row.nameFa,
      brand: row.brand,
      detail: detailLine(row.details),
      href: row.part === "shops" ? `/admin/perfumes/${row.slug}` : `/admin/perfumes/${row.slug}#${row.part}`,
    }));
}

async function loadGrouped(stamp: string) {
  if (kindCache?.stamp === stamp) return kindCache.grouped;
  const [catalog, index] = await Promise.all([loadAdminCatalog(), loadIssueIndex()]);
  if (catalog.store !== "ready" || index.store !== "ready") return null;

  const brandOf = new Map(catalog.perfumes.map((perfume) => [perfume.slug, perfume.brand]));
  const grouped = new Map<IssueKind, Map<string, KindBucket>>();
  for (const issue of index.issues) {
    const bucket = grouped.get(issue.kind) ?? new Map();
    const current = bucket.get(issue.slug) ?? {
      slug: issue.slug,
      nameFa: issue.nameFa,
      brand: brandOf.get(issue.slug) ?? "",
      part: issue.part,
      details: [],
    };
    if (issue.detail && !current.details.includes(issue.detail)) current.details.push(issue.detail);
    bucket.set(issue.slug, current);
    grouped.set(issue.kind, bucket);
  }
  kindCache = { stamp, grouped };
  return grouped;
}

function detailLine(details: string[]) {
  if (details.length === 0) return "";
  const shown = details.slice(0, 3);
  const rest = details.length - shown.length;
  const line = shown.join("، ");
  return rest > 0 ? `${line} و ${fa(rest)} تای دیگر` : line;
}

export function invalidateOverviewDeskMemory() {
  indexCache = null;
  indexFlight = null;
  kindCache = null;
}
