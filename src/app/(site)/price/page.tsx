"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Search, Store } from "lucide-react";
import { PerfumePhoto } from "@/components/Bottle";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { allPerfumes, listedPrice, publicLead, shownOffers } from "@/lib/catalog";
import { cn, faNum } from "@/lib/format";
import { offerCountLabel, priceFromLabel } from "@/lib/price/public";
import { perfumesMatchingName } from "@/lib/suggest";

export default function PriceHomePage() {
  return (
    <Suspense>
      <PriceHomeScreen />
    </Suspense>
  );
}

function PriceHomeScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = (params.get("q") ?? "").trim();
  const [query, setQuery] = useState(initial);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return allPerfumes()
        .map((perfume) => ({ perfume, offers: shownOffers(perfume).length, lead: publicLead(perfume)?.price ?? listedPrice(perfume) }))
        .filter((item) => item.offers > 0 || item.lead)
        .sort((a, b) => (b.offers || 0) - (a.offers || 0))
        .slice(0, 24);
    }
    return perfumesMatchingName(q).map((perfume) => ({
      perfume,
      offers: shownOffers(perfume).length,
      lead: publicLead(perfume)?.price ?? listedPrice(perfume),
    }));
  }, [query]);

  return (
    <Shell back={{ href: "/", label: "خانه" }}>
      <article className="vf app step-in px-5 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <p className="text-label text-muted-foreground">سنتیا · قیمت</p>
        <h1 className="mt-1 text-balance text-display font-bold">جست‌وجوی قیمت عطر</h1>
        <p className="mt-2 text-pretty text-body text-muted-foreground">
          نام عطر، برند یا فروشنده را بزن؛ حجم و وضعیت کالا را روی صفحهٔ هر عطر فیلتر کن.
        </p>

        <form
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            const q = query.trim();
            router.replace(q ? `/price?q=${encodeURIComponent(q)}` : "/price");
          }}
        >
          <label className="block text-label font-medium" htmlFor="price-q">
            جست‌وجو
          </label>
          <div className="mt-2 flex gap-2">
            <Input
              id="price-q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="نام عطر، برند یا فروشنده…"
              className="min-h-11"
              autoComplete="off"
            />
            <Button type="submit" size="icon" className="min-h-11 min-w-11 shrink-0" aria-label="جست‌وجو">
              <Search strokeWidth={2} />
            </Button>
          </div>
        </form>

        {matches.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={Store}
            title="عطری پیدا نشد"
            description="نام را کوتاه‌تر بنویس یا از فهرست خانه شروع کن."
          />
        ) : (
          <ul className="mt-5 flex flex-col gap-3">
            {matches.map(({ perfume, offers, lead }) => (
              <li key={perfume.slug}>
                <Card className="p-0">
                  <Link
                    href={`/price/p/${perfume.slug}`}
                    className="flex min-h-16 items-center gap-3 rounded-surface p-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <PerfumePhoto perfume={perfume} sizes="thumb" alt="" className="h-16 w-12 shrink-0 rounded-control" />
                    <span className="min-w-0 flex-1 text-start">
                      <span className="block text-title font-semibold">{perfume.nameFa}</span>
                      <span className="mt-1 block text-label text-muted-foreground">
                        {perfume.nameEn} · {perfume.brand}
                      </span>
                      <span className="mt-1 block text-label font-medium">
                        {lead ? priceFromLabel(perfume) : "قیمت به‌زودی"}
                        {offers > 0 ? ` · ${offerCountLabel(offers)}` : ""}
                      </span>
                    </span>
                    <ChevronLeft className={cn("size-4 shrink-0 text-muted-foreground")} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 text-pretty text-label text-muted-foreground">
          {faNum(matches.length)} نتیجه · قیمت‌ها از فروشگاه‌های منتخب و فروشندگان لیست‌شده است.
        </p>
      </article>
    </Shell>
  );
}
