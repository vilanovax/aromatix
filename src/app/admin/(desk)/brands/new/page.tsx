import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { catalogReady } from "@/lib/admin/shop-desk";
import { guardSection } from "@/lib/auth/admin";

const BrandEditor = dynamic(() => import("@/app/admin/brand-editor").then((module) => module.BrandEditor), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "برند جدید · مدیریت سنتیا" };

export default async function NewBrandPage() {
  await guardSection("brands");
  if (!(await catalogReady())) redirect("/admin/brands");

  return (
    <div className="mx-auto max-w-3xl">
      <BrandEditor mode="create" />
    </div>
  );
}
