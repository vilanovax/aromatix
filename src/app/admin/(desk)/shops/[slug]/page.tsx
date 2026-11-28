import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import { FormEditorFallback } from "@/app/admin/editor-fallbacks";
import { loadShopDesk } from "@/lib/admin/shop-desk";
import { guardSection } from "@/lib/auth/admin";
import { displayPhone } from "@/lib/auth/phone";
import { db } from "@/prisma/db";

const ShopEditor = dynamic(() => import("@/app/admin/shop-editor").then((module) => module.ShopEditor), {
  loading: () => <FormEditorFallback />,
});
const ShopOwnerCard = dynamic(() => import("@/app/admin/shop-owner-card").then((module) => module.ShopOwnerCard), {
  loading: () => <FormEditorFallback />,
});

export const metadata: Metadata = { title: "ویرایش فروشگاه · مدیریت سنتیا" };

export default async function EditShopPage({ params }: { params: Promise<{ slug: string }> }) {
  await guardSection("shops");
  const desk = await loadShopDesk();
  if (!desk.ready) redirect("/admin/shops");
  const { slug } = await params;
  const shop = desk.shops.find((item) => item.slug === slug);
  if (!shop) notFound();
  const offerCount = desk.offerCounts[shop.slug] ?? 0;

  let owner: { id: number; name: string; phone: string } | null = null;
  if (shop.ownerUserId) {
    const user = await db.orm.aroma.User.where((row) => row.id.eq(shop.ownerUserId!))
      .select("id", "name", "phone")
      .first();
    if (user) owner = { id: user.id, name: user.name, phone: displayPhone(user.phone) };
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <ShopEditor mode="edit" shop={shop} offerCount={offerCount} />
      <ShopOwnerCard slug={shop.slug} kind={shop.kind} ingestChannel={shop.ingestChannel} owner={owner} />
    </div>
  );
}
