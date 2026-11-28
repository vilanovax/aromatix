import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { catalogReady } from "@/lib/admin/shop-desk";
import { guardSection } from "@/lib/auth/admin";
import { db } from "@/prisma/db";

const BrandEditor = dynamic(() => import("@/app/admin/brand-editor").then((module) => module.BrandEditor), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "ویرایش برند · مدیریت سنتیا" };

export default async function EditBrandPage({ params }: { params: Promise<{ slug: string }> }) {
  await guardSection("brands");
  if (!(await catalogReady())) redirect("/admin/brands");
  const { slug } = await params;
  const [brand, count] = await Promise.all([
    db.orm.aroma.CatalogBrand.where((row) => row.slug.eq(slug))
      .select("slug", "nameFa", "nameEn", "description", "logo", "website", "instagram", "active")
      .first(),
    db.orm.aroma.CatalogPerfume.where((row) => row.brandSlug.eq(slug)).aggregate((aggregate) => ({ total: aggregate.count() })),
  ]);
  if (!brand) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <BrandEditor
        mode="edit"
        brand={{
          slug: brand.slug,
          nameFa: brand.nameFa,
          nameEn: brand.nameEn,
          description: brand.description,
          logo: brand.logo,
          website: brand.website,
          instagram: brand.instagram,
          active: brand.active,
        }}
        perfumeCount={count.total}
      />
    </div>
  );
}
