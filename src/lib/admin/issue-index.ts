import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { readCachedAdminCatalog } from "@/lib/admin/catalog-cache";
import { CATALOG_INDEX_VERSION, readCatalogStamp } from "@/lib/admin/catalog-stamp";
import { ISSUE_INDEX_TAG } from "@/lib/admin/data-cache";
import { catalogIssues, type CatalogIssue } from "@/lib/admin/health";
import {
  clearIssueSnapshot,
  readIssueSnapshot,
  writeIssueSnapshot,
  type IssueSnapshotPayload,
} from "@/lib/admin/issue-snapshot";

export type IssueIndex =
  | { store: "offline" | "empty" }
  | {
      store: "ready";
      stamp: string;
      issues: CatalogIssue[];
      bySlug: Map<string, CatalogIssue[]>;
      openPerfumes: number;
      issueCount: number;
    };

type ReadyIndex = Extract<IssueIndex, { store: "ready" }>;

type StoredReadyIndex = IssueSnapshotPayload;

let memory: ReadyIndex | null = null;
let flight: { stamp: string; promise: Promise<IssueIndex> } | null = null;

export function invalidateIssueIndexMemory() {
  memory = null;
  flight = null;
}

/** Drop durable + in-process index so the next read rebuilds against the new stamp. */
export async function bustIssueIndex() {
  invalidateIssueIndexMemory();
  await clearIssueSnapshot();
}

/** Rebuild and persist after catalog writes (fire-and-forget from publish). */
export async function warmIssueIndex(): Promise<void> {
  invalidateIssueIndexMemory();
  let stamp = "";
  try {
    stamp = await readCatalogStamp();
  } catch (error) {
    console.error(error);
    return;
  }
  if (stamp.startsWith(`${CATALOG_INDEX_VERSION}:0:`)) {
    await clearIssueSnapshot();
    return;
  }
  const stored = await computeIndex(stamp);
  if ("store" in stored) {
    await clearIssueSnapshot();
    return;
  }
  await writeIssueSnapshot(stored);
  memory = hydrate(stored);
}

const computeCachedIndex = unstable_cache(
  async (stamp: string): Promise<StoredReadyIndex | { store: "empty" }> => computeIndex(stamp),
  ["admin-issue-index-by-stamp"],
  { tags: [ISSUE_INDEX_TAG], revalidate: 300 },
);

async function computeIndex(stamp: string): Promise<StoredReadyIndex | { store: "empty" }> {
  const catalog = await readCachedAdminCatalog(stamp);
  if (catalog.store !== "ready") return { store: "empty" };
  const issues = catalogIssues(catalog.perfumes);
  const open = new Set(issues.map((issue) => issue.slug));
  return {
    stamp,
    issues,
    openPerfumes: open.size,
    issueCount: issues.length,
  };
}

function hydrate(stored: StoredReadyIndex): ReadyIndex {
  const bySlug = new Map<string, CatalogIssue[]>();
  for (const issue of stored.issues) {
    const current = bySlug.get(issue.slug);
    if (current) current.push(issue);
    else bySlug.set(issue.slug, [issue]);
  }
  return {
    store: "ready",
    stamp: stored.stamp,
    issues: stored.issues,
    bySlug,
    openPerfumes: stored.openPerfumes,
    issueCount: stored.issueCount,
  };
}

export const loadIssueIndex = cache(async (): Promise<IssueIndex> => {
  let stamp = "";
  try {
    stamp = await readCatalogStamp();
  } catch (error) {
    console.error(error);
    return { store: "offline" };
  }
  if (stamp.startsWith(`${CATALOG_INDEX_VERSION}:0:`)) return { store: "empty" };
  if (memory?.stamp === stamp) return memory;
  if (!flight || flight.stamp !== stamp) {
    const flightStamp = stamp;
    const promise = resolveIndex(flightStamp)
      .then((index) => {
        if (index.store === "ready") memory = index;
        return index;
      })
      .finally(() => {
        if (flight?.promise === promise) flight = null;
      });
    flight = { stamp: flightStamp, promise };
  }
  return flight.promise;
});

async function resolveIndex(stamp: string): Promise<IssueIndex> {
  const fromDb = await readIssueSnapshot(stamp);
  if (fromDb) return hydrate(fromDb);

  const stored = await computeCachedIndex(stamp);
  if ("store" in stored) return stored;

  void writeIssueSnapshot(stored);
  return hydrate(stored);
}
