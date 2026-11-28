import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { loadArticleDesk } from "@/lib/knowledge-server";
import { guardSection } from "@/lib/auth/admin";

const ArticleEditor = dynamic(() => import("@/app/admin/article-editor").then((module) => module.ArticleEditor), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "مقاله جدید · مدیریت سنتیا" };

export default async function NewArticlePage() {
  await guardSection("learn");
  const { store, articles } = await loadArticleDesk();
  if (store !== "ready") redirect("/admin/learn");

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/learn" className="text-label text-muted-foreground">
        دانستنی‌ها
      </Link>
      <h1 className="mt-2 text-headline font-bold">مقاله جدید</h1>
      <ArticleEditor mode="create" nextSort={articles.length} />
    </div>
  );
}
