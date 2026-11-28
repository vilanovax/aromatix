import Link from "next/link";
import { notFound } from "next/navigation";
import { PerfumePhoto } from "@/components/Bottle";
import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui/card";
import { getPerfume } from "@/lib/catalog";
import { loadCatalog } from "@/lib/catalog-server";
import { millionToman } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";
import { shopKindLabel } from "@/lib/price/sku";
import { db } from "@/prisma/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug)).first();
  if (!shop) return pageMeta("فروشنده", "صفحهٔ فروشنده عطر");
  return pageMeta(shop.nameFa, `${shopKindLabel(shop.kind)} · قیمت عطر در سنتیا`);
}

export default async function SellerPage({ params }: { params: Promise<{ slug: string }> }) {
  await loadCatalog();
  const { slug } = await params;
  const shop = await db.orm.aroma.CatalogShop.where((row) => row.slug.eq(slug))
    .where((row) => row.active.eq(true))
    .first();
  if (!shop) notFound();

  const offers = await db.orm.aroma.CatalogOffer.where((row) => row.sellerSlug.eq(slug))
    .where((row) => row.active.eq(true))
    .orderBy((row) => row.price.asc())
    .limit(60)
    .all();
  const variants = offers.length
    ? await db.orm.aroma.CatalogVariant.where((row) => row.id.in(offers.map((item) => item.variantId))).all()
    : [];
  const variantById = new Map(variants.map((item) => [item.id, item]));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: shop.nameFa,
    url: shop.website || undefined,
    description: shop.description || undefined,
  };

  return (
    <Shell back={{ href: "/price", label: "قیمت" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="vf app step-in px-5 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <p className="text-label text-muted-foreground">{shopKindLabel(shop.kind)}</p>
        <h1 className="mt-1 text-display font-bold">{shop.nameFa}</h1>
        {shop.description ? <p className="mt-2 text-pretty text-body text-muted-foreground">{shop.description}</p> : null}
        <div className="mt-3 flex flex-wrap gap-3 text-label">
          {shop.website ? (
            <a href={shop.website} className="underline-offset-4 hover:underline" target="_blank" rel="noreferrer" dir="ltr">
              وب‌سایت
            </a>
          ) : null}
          {shop.instagram ? (
            <a href={shop.instagram} className="underline-offset-4 hover:underline" target="_blank" rel="noreferrer" dir="ltr">
              اینستاگرام
            </a>
          ) : null}
        </div>

        <h2 className="mt-8 text-title font-semibold">عطرها و قیمت‌ها</h2>
        <ul className="mt-3 space-y-3">
          {offers.map((offer) => {
            const variant = variantById.get(offer.variantId);
            const perfume = variant ? getPerfume(variant.perfumeSlug) : undefined;
            return (
              <li key={offer.id}>
                <Card className="p-0">
                  <Link
                    href={perfume ? `/price/p/${perfume.slug}` : "/price"}
                    className="flex items-center gap-3 p-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {perfume ? (
                      <PerfumePhoto perfume={perfume} sizes="thumb" alt="" className="h-14 w-10 shrink-0 rounded-control" />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold">{perfume?.nameFa ?? variant?.perfumeSlug}</span>
                      <span className="mt-1 block text-label text-muted-foreground">
                        {variant ? `${variant.volumeMl} میل · ${variant.condition}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-body font-semibold">{millionToman(offer.price)}</span>
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      </article>
    </Shell>
  );
}
