"use client";

import { useMemo, useState, useTransition } from "react";
import { Bell, Camera, Sparkles, Store } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { cn, faNum, millionToman } from "@/lib/format";
import { freshnessLabel, offerIsFresh } from "@/lib/price/labels";
import {
  availableConditions,
  availableVolumes,
  filterOffers,
  offerMetaLine,
  sellerLine,
  sortOffers,
  type PriceSort,
  volumeLabel,
} from "@/lib/price/public";
import { conditionLabel } from "@/lib/price/sku";
import type { OfferCondition, Perfume, ShopOffer } from "@/lib/types";

export function PriceOfferBoard({
  perfume,
  offers,
  canAlert = false,
  alertArmed = false,
}: {
  perfume: Perfume;
  offers: ShopOffer[];
  canAlert?: boolean;
  alertArmed?: boolean;
}) {
  const volumes = availableVolumes(offers);
  const conditions = availableConditions(offers);
  const [volumeMl, setVolumeMl] = useState<number | null>(volumes[0] ?? perfume.volumeMl ?? null);
  const [condition, setCondition] = useState<OfferCondition | null>(conditions[0] ?? "sealed");
  const [sort, setSort] = useState<PriceSort>("cheapest");
  const [pending, startTransition] = useTransition();
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [armed, setArmed] = useState(alertArmed);

  const filtered = useMemo(
    () => sortOffers(filterOffers(offers, { volumeMl, condition }), sort),
    [offers, volumeMl, condition, sort],
  );
  const lead = filtered[0];

  async function armAlert() {
    if (!lead?.variantId) {
      setAlertMessage("برای هشدار باید پیشنهاد با شناسهٔ کالا باشد.");
      return;
    }
    startTransition(async () => {
      const response = await fetch("/api/price-alerts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ variantId: lead.variantId, maxPrice: lead.price }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !data?.ok) {
        setAlertMessage(data?.error ?? "هشدار ثبت نشد.");
        return;
      }
      setArmed(true);
      setAlertMessage("وقتی ارزان‌تر شد خبرت می‌کنیم.");
    });
  }

  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-label text-muted-foreground">{perfume.nameEn}</p>
          <h1 className="text-balance text-display font-bold">{perfume.nameFa}</h1>
          {lead ? (
            <p className="mt-2 text-title font-semibold">از {millionToman(lead.price)}</p>
          ) : (
            <p className="mt-2 text-body text-muted-foreground">برای این فیلتر پیشنهادی نیست.</p>
          )}
          <p className="mt-1 text-label text-muted-foreground">{faNum(filtered.length)} پیشنهاد فروش</p>
        </div>
      </div>

      {volumes.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="حجم">
          {volumes.map((ml) => (
            <Button
              key={ml}
              type="button"
              size="sm"
              variant={volumeMl === ml ? "default" : "outline"}
              className="min-h-11"
              onClick={() => setVolumeMl(ml)}
            >
              {volumeLabel(ml)}
            </Button>
          ))}
        </div>
      ) : null}

      {conditions.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="وضعیت کالا">
          {conditions.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={condition === item ? "default" : "outline"}
              className="min-h-11 rounded-full"
              onClick={() => setCondition(item)}
            >
              {conditionLabel(item)}
            </Button>
          ))}
        </div>
      ) : null}

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-title font-semibold">پیشنهاد فروشندگان</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11"
          onClick={() => setSort((value) => (value === "cheapest" ? "fresh" : "cheapest"))}
        >
          {sort === "cheapest" ? "ارزان‌ترین" : "تازه‌ترین بررسی"}
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState className="mt-4" icon={Store} title="پیشنهادی با این فیلتر نیست" description="حجم یا وضعیت دیگری را امتحان کن." />
      ) : (
        <Card className="mt-3 p-0">
          <ul>
            {filtered.map((offer, index) => (
              <li key={`${offer.shopSlug ?? offer.shop}-${offer.variantId ?? index}-${offer.price}`}>
                {index > 0 ? <Separator /> : null}
                <OfferRow offer={offer} perfumeSlug={perfume.slug} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-4 flex flex-col gap-2">
        {canAlert ? (
          <Button type="button" variant="outline" className="min-h-12 w-full gap-2" disabled={pending || armed || !lead} onClick={armAlert}>
            <Bell strokeWidth={1.5} />
            {armed ? "هشدار قیمت فعال است" : "وقتی ارزان‌تر شد به من خبر بده"}
          </Button>
        ) : (
          <Button href="/login" variant="outline" className="min-h-12 w-full gap-2">
            <Bell strokeWidth={1.5} />
            برای هشدار قیمت وارد شو
          </Button>
        )}
        <Button href={`/perfume/${perfume.slug}?from=${encodeURIComponent(`/price/p/${perfume.slug}`)}`} className="min-h-12 w-full gap-2">
          <Sparkles strokeWidth={1.5} />
          این عطر مناسب سلیقه من هست؟
        </Button>
        <p className="text-center text-label text-muted-foreground">بررسی توسط دستیار هوشمند سنتیا</p>
      </div>

      {alertMessage ? (
        <Alert className="mt-3" variant="info">
          {alertMessage}
        </Alert>
      ) : null}
    </div>
  );
}

function OfferRow({ offer, perfumeSlug }: { offer: ShopOffer; perfumeSlug: string }) {
  const Icon = offer.shopKind === "instagram" || offer.shopKind === "blogger" ? Camera : Store;
  const fresh = offerIsFresh(offer);
  const href = offer.href || (offer.shopSlug ? `/seller/${offer.shopSlug}` : "#");
  const external = /^https:\/\//.test(href);
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function report(topic: "wrong_price" | "out_of_stock") {
    startTransition(async () => {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: perfumeSlug,
          topic,
          body: topic === "out_of_stock" ? "این پیشنهاد ناموجود است." : "قیمت این پیشنهاد غلط به نظر می‌رسد.",
          offerId: offer.offerId ?? null,
          variantId: offer.variantId ?? null,
        }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      setReportMsg(response.ok ? "گزارش ثبت شد." : data?.error ?? "گزارش ثبت نشد.");
    });
  }

  return (
    <div className="px-4 py-3">
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="flex min-h-14 items-center gap-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-secondary text-foreground">
          <Icon strokeWidth={1.5} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-body font-semibold">{offer.shop}</span>
            {offer.sponsored ? (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-label text-muted-foreground">پیشنهاد ویژه</span>
            ) : null}
            {fresh ? <span className="rounded-full bg-secondary px-2 py-0.5 text-label text-muted-foreground">بررسی ≤۲۴س</span> : null}
          </span>
          <span className="mt-1 block text-label text-muted-foreground">
            {sellerLine(offer)} · {offerMetaLine(offer)}
          </span>
          <span className="mt-1 block text-label text-muted-foreground">{freshnessLabel(offer)}</span>
        </span>
        <span className={cn("shrink-0 text-body font-semibold")}>{millionToman(offer.price)}</span>
      </a>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="ghost" className="min-h-11" disabled={pending} onClick={() => report("wrong_price")}>
          قیمت غلط
        </Button>
        <Button type="button" size="sm" variant="ghost" className="min-h-11" disabled={pending} onClick={() => report("out_of_stock")}>
          ناموجود
        </Button>
      </div>
      {reportMsg ? <p className="mt-1 text-label text-muted-foreground">{reportMsg}</p> : null}
    </div>
  );
}
