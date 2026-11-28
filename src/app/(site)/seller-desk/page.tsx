import Link from "next/link";
import { redirect } from "next/navigation";
import { SellerDeskForm } from "@/app/(site)/seller-desk/seller-desk-form";
import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui/card";
import { loadCatalog } from "@/lib/catalog-server";
import { pageMeta } from "@/lib/page-meta";
import { millionToman } from "@/lib/format";
import { currentSellerShop } from "@/lib/price/seller-auth";
import { db } from "@/prisma/db";

export const metadata = pageMeta("پنل فروشنده", "ثبت و ویرایش قیمت عطر برای فروشگاه یا بلاگر.");

export default async function SellerDeskPage() {
  const session = await currentSellerShop();
  if (!session) {
    redirect("/login?next=/seller-desk");
  }
  await loadCatalog();
  const offers = await db.orm.aroma.CatalogOffer.where((row) => row.sellerSlug.eq(session.shop.slug))
    .where((row) => row.active.eq(true))
    .orderBy((row) => row.checkedAt.desc())
    .limit(40)
    .all();
  const variants = offers.length
    ? await db.orm.aroma.CatalogVariant.where((row) => row.id.in(offers.map((item) => item.variantId))).all()
    : [];
  const variantById = new Map(variants.map((item) => [item.id, item]));

  return (
    <Shell back={{ href: `/seller/${session.shop.slug}`, label: "صفحهٔ من" }}>
      <article className="vf app step-in px-5 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <p className="text-label text-muted-foreground">پنل فروشنده</p>
        <h1 className="mt-1 text-display font-bold">{session.shop.nameFa}</h1>
        <p className="mt-2 text-body text-muted-foreground">
          قیمت و موجودی را اینجا به‌روز کن. صفحهٔ عمومی:{" "}
          <Link href={`/seller/${session.shop.slug}`} className="underline-offset-4 hover:underline">
            /seller/{session.shop.slug}
          </Link>
        </p>

        <SellerDeskForm defaultHref={session.shop.website || session.shop.instagram} />

        <h2 className="mt-8 text-title font-semibold">پیشنهادهای فعال</h2>
        <ul className="mt-3 space-y-3">
          {offers.map((offer) => {
            const variant = variantById.get(offer.variantId);
            return (
              <li key={offer.id}>
                <Card className="p-4">
                  <p className="text-body font-semibold">{variant?.perfumeSlug ?? "—"}</p>
                  <p className="mt-1 text-label text-muted-foreground">
                    {variant ? `${variant.volumeMl}ml · ${variant.condition}` : ""} · {millionToman(offer.price)} · {offer.stock}
                  </p>
                </Card>
              </li>
            );
          })}
        </ul>
      </article>
    </Shell>
  );
}
