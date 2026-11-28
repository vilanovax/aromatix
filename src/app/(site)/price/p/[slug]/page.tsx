import { notFound } from "next/navigation";
import { PerfumePhoto } from "@/components/Bottle";
import { PriceOfferBoard } from "@/components/PriceOfferBoard";
import { Shell } from "@/components/Shell";
import { ensureOfferBackfill } from "@/lib/admin/offer-feed";
import { currentUser } from "@/lib/auth/current";
import { shownOffers } from "@/lib/catalog";
import { loadPerfumeBySlug } from "@/lib/catalog-perfume";
import { pageMeta } from "@/lib/page-meta";
import { offerCountLabel, priceFromLabel } from "@/lib/price/public";
import { db } from "@/prisma/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const perfume = await loadPerfumeBySlug(slug);
  if (!perfume) return pageMeta("قیمت عطر", "مقایسه قیمت عطر");
  return pageMeta(`قیمت ${perfume.nameFa}`, `${priceFromLabel(perfume)} · ${offerCountLabel(shownOffers(perfume).length)} · سنتیا`);
}

export default async function PricePerfumePage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureOfferBackfill().catch(() => null);
  const { slug } = await params;
  const perfume = await loadPerfumeBySlug(slug);
  if (!perfume) notFound();

  const user = await currentUser();
  const offers = shownOffers(perfume);
  let alertArmed = false;
  if (user?.id) {
    const variantIds = [...new Set(offers.map((item) => item.variantId).filter((id): id is number => typeof id === "number"))];
    if (variantIds.length > 0) {
      const alert = await db.orm.aroma.PriceAlert.where((row) => row.userId.eq(user.id))
        .where((row) => row.active.eq(true))
        .where((row) => row.variantId.in(variantIds))
        .first();
      alertArmed = Boolean(alert);
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: perfume.nameFa,
    alternateName: perfume.nameEn,
    brand: perfume.brand,
    image: perfume.image || undefined,
    offers: offers.slice(0, 20).map((offer) => ({
      "@type": "Offer",
      price: offer.price,
      priceCurrency: "IRR",
      availability: offer.stock === "out_of_stock" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: offer.href || undefined,
      seller: { "@type": "Organization", name: offer.shop },
    })),
  };

  return (
    <Shell back={{ href: `/perfume/${perfume.slug}`, label: perfume.nameFa }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="vf app mx-auto max-w-3xl px-5 py-6">
        <div className="flex gap-4">
          <PerfumePhoto perfume={perfume} className="size-24 shrink-0 rounded-surface" />
          <div className="min-w-0">
            <h1 className="text-headline font-bold text-balance">قیمت {perfume.nameFa}</h1>
            <p className="mt-1 text-body text-muted-foreground">{perfume.brand}</p>
            <p className="mt-2 text-label text-muted-foreground">
              {priceFromLabel(perfume)} · {offerCountLabel(offers.length)}
            </p>
          </div>
        </div>
        <div className="mt-6">
          <PriceOfferBoard perfume={perfume} offers={offers} canAlert={Boolean(user)} alertArmed={alertArmed} />
        </div>
      </div>
    </Shell>
  );
}
