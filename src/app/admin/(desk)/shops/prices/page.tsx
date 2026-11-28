import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OfferDesk } from "@/app/admin/offer-desk";
import { PriceBoardView } from "@/app/admin/price-board";
import { loadPriceBoard } from "@/lib/admin/price-board";
import { loadShopDesk } from "@/lib/admin/shop-desk";
import { guardSection } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "به‌روزرسانی قیمت · مدیریت سنتیا" };

export default async function ShopPricesPage({ searchParams }: { searchParams: Promise<{ shop?: string }> }) {
  await guardSection("shops");
  const [{ shop }, desk] = await Promise.all([searchParams, loadShopDesk()]);
  if (!desk.ready) redirect("/admin/shops");
  const initialShop = typeof shop === "string" && desk.shops.some((item) => item.slug === shop) ? shop : "";
  const board = await loadPriceBoard(initialShop || undefined);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/shops" className="inline-flex min-h-11 items-center text-label text-muted-foreground">
        فروشگاه‌ها
      </Link>
      <h1 className="mt-1 text-headline font-bold text-balance">به‌روزرسانی قیمت</h1>
      <p className="mt-2 max-w-xl text-pretty text-body text-muted-foreground">
        قیمت هر عطر را در فروشگاه‌ها ببین. فایل فقط برای عوض کردن عددهاست؛ پرش بالای ۴۰٪ تا تأیید تو منتشر نمی‌شود.
      </p>
      <div className="mt-5">
        <PriceBoardView board={board} />
      </div>
      <div className="mt-6">
        <OfferDesk shops={desk.shops.map((item) => ({ slug: item.slug, nameFa: item.nameFa }))} initialShop={initialShop} />
      </div>
    </div>
  );
}
