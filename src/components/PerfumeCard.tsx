"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { AccordMark } from "@/components/AccordMark";
import { PerfumePhoto } from "@/components/Bottle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cheaperUnconfirmed, guidePrice, publicLead } from "@/lib/catalog";
import { offerAvailability, offerStockLine } from "@/lib/offer-stock";
import { cn, faNum, millionToman, ordinalWord } from "@/lib/format";
import { perfumeHref } from "@/lib/nav";
import { useAroma } from "@/lib/store";
import type { Perfume } from "@/lib/types";

export function PerfumeCard({ perfume, rank }: { perfume: Perfume; rank: number }) {
  const { compare, toggleCompare, openShops } = useAroma();
  const offer = publicLead(perfume);
  const guide = guidePrice(perfume);
  const cheaper = cheaperUnconfirmed(perfume);
  const picked = compare.includes(perfume.slug);
  const href = perfumeHref(perfume.slug, "/results");

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="pt-2 text-label font-medium text-muted-foreground">پیشنهاد {ordinalWord(rank)}</p>
        <Button
          variant={picked ? "default" : "outline"}
          size="sm"
          aria-pressed={picked}
          onClick={() => toggleCompare(perfume.slug)}
          aria-label={picked ? `حذف ${perfume.nameFa} از مقایسه` : `افزودن ${perfume.nameFa} به مقایسه`}
          className={cn("min-h-11 !rounded-full px-3 font-medium", !picked && "!bg-card")}
        >
          {picked ? <Check strokeWidth={2} /> : null}
          مقایسه
        </Button>
      </div>

      <Link
        href={href}
        className="mt-2 flex items-start gap-3 rounded-control outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <PerfumePhoto
          perfume={perfume}
          sizes="card"
          alt=""
          className="h-28 w-20 shrink-0 rounded-control"
        />
        <span className="min-w-0 flex-1 pt-1">
          <span className="block text-title font-semibold text-foreground">{perfume.nameFa}</span>
          <span className="mt-1 block text-label text-muted-foreground">{perfume.brand}</span>
        </span>
      </Link>

      <div className="mt-3">
        <AccordMark accords={perfume.accords} names />
      </div>

      <p className="mt-3 text-pretty text-body">{perfume.why}</p>

      <div className="mt-3 border-t border-border pt-3">
        <Button
          variant="ghost"
          onClick={() => openShops(perfume.slug)}
          className="!h-auto w-full !flex-col !items-start !justify-start gap-1 !whitespace-normal text-start font-normal"
        >
          <span className="text-body font-semibold">
            {offer ? (
              <>
                از {millionToman(offer.price)}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {faNum(perfume.shops.length)} فروشنده
                </span>
              </>
            ) : guide ? (
              <>
                حدود {millionToman(guide)}
                <span className="font-normal text-muted-foreground">، برآورد کاتالوگ</span>
              </>
            ) : (
              "قیمت فروشگاه به‌زودی"
            )}
          </span>
          {offer ? (
            <span className="mt-1 flex items-center gap-2 text-label font-normal text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  offerAvailability(offer) === "in_stock" && "bg-stock-ok",
                  offerAvailability(offer) === "unknown" && "bg-stock-pending",
                  offerAvailability(offer) === "out_of_stock" && "bg-destructive",
                )}
              />
              <span className="min-w-0 text-pretty">
                {offerStockLine(offer)}
                {cheaper ? ` · ${cheaper.shop} ${millionToman(cheaper.price)}` : ""}
              </span>
            </span>
          ) : null}
        </Button>
        <Button href={`/price/p/${perfume.slug}`} variant="outline" size="sm" className="mt-2 min-h-11 w-full">
          مقایسه فروشنده‌ها
        </Button>
      </div>

      <p className="sr-only">رتبهٔ {faNum(rank)}</p>
    </Card>
  );
}
