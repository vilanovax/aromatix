"use client";

import { Suspense, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Check, ChevronLeft, SearchX } from "lucide-react";
import { AccordMark } from "@/components/AccordMark";
import { AlternativeGroups } from "@/components/AlternativeGroups";
import { PerfumePhoto } from "@/components/Bottle";
import { ForYou } from "@/components/ForYou";
import { NoteStack } from "@/components/NoteStack";
import { PerfumeEcosystem } from "@/components/PerfumeEcosystem";
import { MarketJump, PerfumeMarket } from "@/components/PerfumeMarket";
import { TermChip } from "@/components/TermSheet";
import { Shell } from "@/components/Shell";
import { ReportPerfume, ReportPerfumeButton, ReportPerfumePanel } from "@/components/ReportPerfume";
import { TasteRow } from "@/components/TasteRow";
import { BrandLink } from "@/components/BrandLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getPerfume, isPublicPerfume, performanceLabel, seasonShort } from "@/lib/catalog";
import { entryForConcentration } from "@/lib/knowledge";
import { fragranticaHref } from "@/lib/fragrantica";
import { cn, faNum } from "@/lib/format";
import { resolvePerfumeBack } from "@/lib/nav";
import { contextFit, faceFromPerfume } from "@/lib/personal-fit";
import { plainScentLine } from "@/lib/plain-scent";
import { rememberVisit } from "@/lib/recent";
import { wearHref } from "@/lib/wear";
import { useAroma } from "@/lib/store";
import type { Season } from "@/lib/types";

export default function PerfumePage() {
  return (
    <Suspense>
      <PerfumeScreen />
    </Suspense>
  );
}

function PerfumeScreen() {
  const params = useParams<{ slug: string }>();
  const search = useSearchParams();
  const found = getPerfume(params.slug);
  const perfume = isPublicPerfume(found) ? found : undefined;
  const { compare, toggleCompare } = useAroma();
  const back = resolvePerfumeBack(search.get("from"));

  if (!perfume) {
    return (
      <Shell back={back}>
        <EmptyState
          className="vf app mx-5 my-10"
          icon={SearchX}
          title="این عطر در نمونه نیست"
          description="از پیشنهادها یکی را باز کن یا دوباره جستجو کن."
          action={
            <Button href={back.href} className="min-h-11">
              برگشت به {back.label}
            </Button>
          }
        />
      </Shell>
    );
  }

  const season = perfume.seasons.includes("all") ? null : perfume.seasons.map((id) => seasonShort(id)).join("، ");
  const showFacts = Boolean(season || perfume.longevity || perfume.sillage);
  const picked = compare.includes(perfume.slug);
  const concentrationEntry = entryForConcentration(perfume.concentration);
  const askedSeason = askedSeasonOf(search.get("season"));
  const face = faceFromPerfume(perfume);
  const context = contextFit(face, { occasion: search.get("occasion"), season: askedSeason });
  const plain = plainScentLine(perfume);
  const focus = search.get("focus");
  const here = `/perfume/${perfume.slug}`;

  useEffect(() => {
    rememberVisit({ href: `/perfume/${perfume.slug}`, label: perfume.nameFa });
  }, [perfume.slug, perfume.nameFa]);

  useEffect(() => {
    if (focus !== "similar" && focus !== "cheaper" && focus !== "market" && focus !== "ecosystem") return;
    const id =
      focus === "cheaper" ? "cheaper" : focus === "market" ? "market" : focus === "ecosystem" ? "ecosystem" : "similar";
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [focus]);

  return (
    <Shell composer back={back}>
      <ReportPerfume slug={perfume.slug} name={perfume.nameFa}>
        <article className="vf app step-in px-5 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
          <figure className="overflow-hidden rounded-surface bg-secondary">
            <PerfumePhoto
              perfume={perfume}
              sizes="hero"
              zoomable
              alt={`شیشهٔ ${perfume.nameFa}`}
              className="flex h-56 w-full items-center justify-center overflow-hidden sm:h-64"
            />
          </figure>

          <header className="mt-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="text-balance text-display font-bold">{perfume.nameFa}</h1>
                <p className="mt-1 text-body text-muted-foreground">
                  <BrandLink name={perfume.brand} from={perfume.slug} />
                </p>
                <p className="mt-1 text-label text-muted-foreground">
                  <bdi dir="ltr">{perfume.nameEn}</bdi>
                </p>
              </div>
              <div className="mt-1 flex shrink-0 items-center gap-2">
                <FragranticaLink name={perfume.nameFa} href={fragranticaHref(perfume.sourceUrl)} />
                <ReportPerfumeButton />
                <Button
                  variant={picked ? "default" : "outline"}
                  size="sm"
                  aria-pressed={picked}
                  aria-label={picked ? `حذف ${perfume.nameFa} از مقایسه` : `افزودن ${perfume.nameFa} به مقایسه`}
                  onClick={() => toggleCompare(perfume.slug)}
                  className={cn("min-h-11 shrink-0 rounded-full! px-3 font-medium", !picked && "bg-card!")}
                >
                  {picked ? <Check strokeWidth={2} /> : null}
                  مقایسه
                </Button>
              </div>
            </div>
            <ReportPerfumePanel />

            <ul className="mt-3 flex flex-wrap justify-start gap-2" aria-label="مشخصات شیشه">
              {perfume.concentration ? (
                <li>
                  {concentrationEntry ? (
                    <TermChip slug={concentrationEntry.slug}>{perfume.concentration}</TermChip>
                  ) : (
                    <Badge className="rounded-full bg-secondary px-3">{perfume.concentration}</Badge>
                  )}
                </li>
              ) : null}
              {perfume.volumeMl != null ? (
                <li>
                  <Badge className="rounded-full bg-secondary px-3">{faNum(perfume.volumeMl)} میلی‌لیتر</Badge>
                </li>
              ) : null}
              {perfume.marketGender !== "مشترک" ? (
                <li>
                  <Badge variant="secondary">{perfume.marketGender}</Badge>
                </li>
              ) : null}
            </ul>
          </header>

          <div className="mt-5">
            <AccordMark accords={perfume.accords} names />
          </div>

          {plain ? (
            <section className="mt-5" aria-labelledby="plain-title">
              <h2 id="plain-title" className="sr-only">
                به زبان ساده
              </h2>
              <p className="text-pretty text-body">{plain}</p>
              {perfume.why && perfume.why.trim() !== plain.trim() ? (
                <p className="mt-3 text-pretty text-body text-muted-foreground">{perfume.why}</p>
              ) : null}
            </section>
          ) : perfume.why ? (
            <p className="mt-5 text-pretty text-body">{perfume.why}</p>
          ) : null}

          <MarketJump perfume={perfume} />

          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById("ecosystem")?.scrollIntoView({ block: "start" })}
            className="mt-3 min-h-11 w-full justify-between! bg-card! px-4 font-medium"
          >
            <span>عطر اصلی، رقیب و مشابه‌ها</span>
            <ChevronLeft strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById("cheaper")?.scrollIntoView({ block: "start" })}
            className="mt-3 min-h-11 w-full justify-between! bg-card! px-4 font-medium"
          >
            <span>شبیه این، ارزان‌تر در ایران</span>
            <ChevronLeft strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <Button
            href={`/layer?a=${encodeURIComponent(perfume.slug)}`}
            variant="ghost"
            className="mt-1 min-h-11 w-full justify-start! px-0! font-medium"
          >
            با عطر دیگری لایه کن
          </Button>
          <Button
            href={`/couple?a=${encodeURIComponent(perfume.slug)}`}
            variant="ghost"
            className="min-h-11 w-full justify-start! px-0! font-medium"
          >
            ست دونفره با عطر دیگر
          </Button>

          <ForYou face={face} context={context} />

          <PerfumeEcosystem perfume={perfume} from={here} />

          {showFacts ? (
            <Card className="mt-8 p-0">
              <div>
                {season ? (
                  <Fact label="فصل" value={season} href={wearHref("season", perfume.seasons, here)} />
                ) : null}
                {perfume.longevity ? (
                  <Fact
                    label="ماندگاری"
                    term="longevity-sillage"
                    value={performanceLabel("longevity", perfume.longevity)}
                  />
                ) : null}
                {perfume.sillage ? (
                  <Fact
                    label="پخش بو"
                    term="longevity-sillage"
                    value={performanceLabel("sillage", perfume.sillage)}
                  />
                ) : null}
              </div>
            </Card>
          ) : null}

          {perfume.notes.length > 0 ? (
            <section className="mt-8" aria-labelledby="pyramid-title">
              <h2 id="pyramid-title" className="text-title font-semibold">
                هرم بو
              </h2>
              <Card className="mt-3 px-4">
                <NoteStack notes={perfume.notes} />
              </Card>
            </section>
          ) : null}

          <AlternativeGroups perfume={perfume} from={here} />

          <PerfumeMarket perfume={perfume} />

          <section className="mt-8" aria-labelledby="taste-title">
            <h2 id="taste-title" className="text-title font-semibold">
              این عطر چطوره؟
            </h2>
            <p className="mt-1 text-pretty text-label text-muted-foreground">
              برای سنتیای من و پیشنهاد بعدی نگه می‌داریم.
            </p>
            <Card className="mt-3 p-2">
              <TasteRow slug={perfume.slug} name={perfume.nameFa} />
            </Card>
          </section>
        </article>
      </ReportPerfume>
    </Shell>
  );
}

function Fact({ label, value, term, href }: { label: string; value: string; term?: string; href?: string }) {
  const { openTerm } = useAroma();
  const body = (
    <>
      <span className="block text-label text-muted-foreground">{label}</span>
      <span className="mt-1 block text-pretty text-body font-semibold">{value}</span>
    </>
  );
  const className =
    "flex min-h-16 w-full flex-col justify-center border-b border-border px-4 py-3 text-start last:border-b-0";
  if (term) {
    return (
      <button
        type="button"
        onClick={() => openTerm(term)}
        className={cn(className, "outline-offset-2 hover:bg-press focus-visible:outline-2 focus-visible:outline-ring")}
      >
        {body}
      </button>
    );
  }
  if (href) {
    return (
      <Link
        href={href}
        className={cn(className, "outline-offset-2 hover:bg-press focus-visible:outline-2 focus-visible:outline-ring")}
      >
        {body}
      </Link>
    );
  }
  return <div className={className}>{body}</div>;
}

function FragranticaLink({ name, href }: { name: string; href: string }) {
  if (!href) {
    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled
        aria-label={`صفحهٔ فراگرانتیکا برای ${name} ثبت نشده`}
        className="min-h-11 min-w-11 shrink-0 rounded-full! bg-card! text-muted-foreground"
      >
        <FragranticaMark />
      </Button>
    );
  }

  return (
    <Button
      href={href}
      variant="outline"
      size="icon"
      aria-label={`دیدن ${name} در فراگرانتیکا`}
      className="min-h-11 min-w-11 shrink-0 rounded-full! bg-card!"
    >
      <FragranticaMark />
    </Button>
  );
}

function FragranticaMark() {
  return (
    <span dir="ltr" aria-hidden="true" className="text-title font-bold leading-none">
      F
    </span>
  );
}

function askedSeasonOf(value: string | null): Season | null {
  if (value === "summer" || value === "winter" || value === "mild") return value;
  return null;
}
