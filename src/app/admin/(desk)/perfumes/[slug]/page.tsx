import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { loadPerfumeAdminTitle, loadPerfumeFormContext } from "@/lib/admin/perfume-form-data";
import { guardSection } from "@/lib/auth/admin";

const PerfumeForm = dynamic(() => import("@/app/admin/perfume-form").then((module) => module.PerfumeForm), {
  loading: () => <FormEditorFallback />,
});

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const name = await loadPerfumeAdminTitle(slug);
  return { title: name ? `${name} · مدیریت سنتیا` : "عطر · مدیریت سنتیا" };
}

export default async function EditPerfumePage({ params }: { params: Promise<Params> }) {
  await guardSection("perfumes");
  const { slug } = await params;
  const context = await loadPerfumeFormContext(slug);
  if (context.store !== "ready" || !context.perfume) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <PerfumeForm
        mode="edit"
        perfume={context.perfume}
        brands={context.brands}
        others={context.others}
        inspirations={context.inspirations}
      />
    </div>
  );
}
