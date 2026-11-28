"use client";

import { Store } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { shownOffers } from "@/lib/catalog";
import { catalogPriceRangeLabel } from "@/lib/perfume-ecosystem";
import { cn, faNum, millionToman } from "@/lib/format";
import { offerAvailability, offerStockLine } from "@/lib/offer-stock";
import type { Perfume, ShopOffer } from "@/lib/types";

export function PerfumeMarket({ perfume }: { perfume: Perfume }) {
  const shops = [...shownOffers(perfume)].sort(compareShops);
  const rangeLabel = catalogPriceRangeLabel(perfume);

  return (
    <section id="market" className="mt-8 scroll-mt-4" aria-labelledby="market-title">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="market-title" className="text-title font-semibold">
            قیمت و فروشگاه
          </h2>
          <p className="mt-1 text-pretty text-label text-muted-foreground">
            قیمت‌های تأییدشدهٔ فروشگاه‌های منتخب؛ اگر به‌روز نباشد فقط بازه می‌آید.
          </p>
        </div>
        <Button href={`/price/p/${perfume.slug}`} variant="outline" size="sm" className="min-h-11 shrink-0">
          مقایسه کامل
        </Button>
      </div>

      {shops.length > 0 ? (
        <Card className="mt-3 p-0">
          <ul>
            {shops.map((shop, index) => (
              <li key={`${shop.shopSlug ?? shop.shop}-${shop.variantId ?? index}`}>
                {index > 0 ? <Separator /> : null}
                <ShopRow offer={shop} />
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <div className="mt-3">
          {rangeLabel ? (
            <Card className="p-4">
              <p className="text-body font-semibold">{rangeLabel}</p>
              <p className="mt-2 text-pretty text-label text-muted-foreground">
                در فروشگاه‌های منتخب قیمت به‌روز ثبت نشده؛ این فقط برآورد کاتالوگ است.
              </p>
            </Card>
          ) : (
            <EmptyState
              className="mt-1"
              icon={Store}
              title="هنوز قیمتی ثبت نشده"
              description="وقتی فروشگاه منتخب قیمت بدهد، اینجا می‌آید."
            />
          )}
        </div>
      )}
    </section>
  );
}

/** نوار فشرده بالای صفحه برای اسکن سریع؛ به بخش فروشگاه می‌پرد. */
export function MarketJump({ perfume }: { perfume: Perfume }) {
  const shops = shownOffers(perfume);
  const lead = [...shops].sort(compareShops)[0];
  const rangeLabel = catalogPriceRangeLabel(perfume);

  let title = "قیمت و فروشگاه";
  let support = "برو به انتهای صفحه";

  if (lead) {
    title = `از ${millionToman(lead.price)}`;
    support = `${lead.shop} · ${faNum(shops.length)} فروشگاه`;
  } else if (rangeLabel) {
    title = rangeLabel;
    support = "برآورد کاتالوگ؛ قیمت فروشگاه به‌روز نیست";
  }

  return (
    <Button
      href={`/price/p/${perfume.slug}`}
      variant="outline"
      className="mt-5 min-h-11 w-full justify-between! bg-card! px-4 text-start font-medium"
    >
      <span className="min-w-0">
        <span className="block text-body font-semibold">{title}</span>
        <span className="mt-1 block text-label font-normal text-muted-foreground">{support}</span>
      </span>
      <span className="shrink-0 text-label text-muted-foreground">جزئیات</span>
    </Button>
  );
}

function ShopRow({ offer }: { offer: ShopOffer }) {
  const stock = offerAvailability(offer);
  return (
    <div className="px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-title font-semibold">{offer.shop}</p>
        <p className="shrink-0 text-body font-medium tabular-nums">{millionToman(offer.price)}</p>
      </div>
      <p className="mt-2 flex items-center gap-2 text-label text-muted-foreground">
        <span
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full",
            stock === "in_stock" && "bg-stock-ok",
            stock === "unknown" && "bg-stock-pending",
            stock === "out_of_stock" && "bg-destructive",
          )}
        />
        <span>{offerStockLine(offer)}</span>
      </p>
      {stock === "in_stock" ? (
        <Button href={offer.href} size="lg" className="mt-4 min-h-12 w-full">
          خرید از {offer.shop}
        </Button>
      ) : (
        <Alert variant="warning" className="mt-4">
          {stock === "out_of_stock"
            ? "این فروشگاه این عطر را ندارد. آخرین قیمت برای مقایسه مانده و لینک خرید نیست."
            : "آخرین قیمت ثبت‌شده است. موجودی تأیید نشده، برای همین لینک خرید نیست."}
        </Alert>
      )}
    </div>
  );
}

function compareShops(a: ShopOffer, b: ShopOffer) {
  const rank = (offer: ShopOffer) => {
    const stock = offerAvailability(offer);
    if (stock === "in_stock") return 0;
    if (stock === "unknown") return 1;
    return 2;
  };
  const byStock = rank(a) - rank(b);
  if (byStock !== 0) return byStock;
  return a.price - b.price;
}
