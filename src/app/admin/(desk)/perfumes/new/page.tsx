import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { loadPerfumeFormContext } from "@/lib/admin/perfume-form-data";
import { guardSection } from "@/lib/auth/admin";

const PerfumeForm = dynamic(() => import("@/app/admin/perfume-form").then((module) => module.PerfumeForm), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "عطر جدید · مدیریت سنتیا" };

export default async function NewPerfumePage() {
  await guardSection("perfumes");
  const context = await loadPerfumeFormContext();
  if (context.store !== "ready" || !context.perfume) redirect("/admin/perfumes");

  return (
    <div className="mx-auto max-w-3xl">
      <PerfumeForm
        mode="create"
        perfume={context.perfume}
        brands={context.brands}
        others={context.others}
        inspirations={context.inspirations}
      />
    </div>
  );
}
