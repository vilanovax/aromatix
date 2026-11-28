import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { catalogReady } from "@/lib/admin/shop-desk";
import { guardSection } from "@/lib/auth/admin";

const ShopEditor = dynamic(() => import("@/app/admin/shop-editor").then((module) => module.ShopEditor), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "فروشگاه جدید · مدیریت سنتیا" };

export default async function NewShopPage() {
  await guardSection("shops");
  if (!(await catalogReady())) redirect("/admin/shops");

  return (
    <div className="mx-auto max-w-3xl">
      <ShopEditor mode="create" />
    </div>
  );
}
