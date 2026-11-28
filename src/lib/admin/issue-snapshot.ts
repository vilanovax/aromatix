import "server-only";
import type { CatalogIssue } from "@/lib/admin/health";
import { db } from "@/prisma/db";

export const ISSUE_SNAPSHOT_KEY = "admin.issueIndex";

export type IssueSnapshotPayload = {
  stamp: string;
  issues: CatalogIssue[];
  openPerfumes: number;
  issueCount: number;
};

export async function readIssueSnapshot(stamp: string): Promise<IssueSnapshotPayload | null> {
  try {
    const row = await db.orm.aroma.AppSetting.where((item) => item.key.eq(ISSUE_SNAPSHOT_KEY)).select("value").first();
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as unknown;
    if (!isPayload(parsed) || parsed.stamp !== stamp) return null;
    return parsed;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function writeIssueSnapshot(payload: IssueSnapshotPayload): Promise<void> {
  const value = JSON.stringify({
    stamp: payload.stamp,
    issues: payload.issues,
    openPerfumes: payload.openPerfumes,
    issueCount: payload.issueCount,
  } satisfies IssueSnapshotPayload);
  try {
    const existing = await db.orm.aroma.AppSetting.where((row) => row.key.eq(ISSUE_SNAPSHOT_KEY)).select("key").first();
    if (existing) {
      await db.orm.aroma.AppSetting.where((row) => row.key.eq(ISSUE_SNAPSHOT_KEY)).update({ value });
      return;
    }
    await db.orm.aroma.AppSetting.create({ key: ISSUE_SNAPSHOT_KEY, value });
  } catch (error) {
    console.error(error);
  }
}

export async function clearIssueSnapshot(): Promise<void> {
  try {
    await db.orm.aroma.AppSetting.where((row) => row.key.eq(ISSUE_SNAPSHOT_KEY)).delete();
  } catch (error) {
    console.error(error);
  }
}

function isPayload(value: unknown): value is IssueSnapshotPayload {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.stamp === "string" &&
    Array.isArray(row.issues) &&
    typeof row.openPerfumes === "number" &&
    typeof row.issueCount === "number"
  );
}
