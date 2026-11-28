import type { Metadata } from "next";
import { ArticleIndex } from "@/app/admin/article-index";
import { PublishLearn } from "@/app/admin/publish-learn";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { loadArticleList } from "@/lib/admin/article-desk";
import { faNum } from "@/lib/format";
import { guardSection } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "دانستنی‌ها · مدیریت سنتیا" };

export default async function LearnAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; group?: string; page?: string }>;
}) {
  await guardSection("learn");
  const params = await searchParams;
  const desk = await loadArticleList(params);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-headline font-bold">دانستنی‌ها</h1>
          <p className="mt-1 text-label text-muted-foreground">
            {desk.store === "ready"
              ? desk.activeCount === desk.total
                ? `${faNum(desk.total)} مقاله`
                : `${faNum(desk.total)} مقاله، ${faNum(desk.total - desk.activeCount)} پنهان`
              : "هنوز چیزی منتشر نشده"}
          </p>
        </div>
        {desk.store === "ready" ? (
          <Button href="/admin/learn/new" size="md" className="shrink-0">
            مقاله جدید
          </Button>
        ) : null}
      </div>

      {desk.store === "offline" ? <EmptyState className="mt-6" title="اتصال فهرست مقاله‌ها برقرار نیست" /> : null}
      {desk.store === "empty" ? (
        <EmptyState
          className="mt-6 max-w-xl"
          title="متن‌ها هنوز در پایگاه نیست"
          description="با انتشار، همین‌جا قابل ویرایش می‌شوند."
          action={<PublishLearn />}
        />
      ) : null}
      {desk.store === "ready" ? (
        <ArticleIndex
          rows={desk.rows}
          total={desk.total}
          filteredCount={desk.filteredCount}
          page={desk.page}
          pages={desk.pages}
          sort={desk.sort}
          group={desk.group}
          query={desk.query}
        />
      ) : null}
    </div>
  );
}
