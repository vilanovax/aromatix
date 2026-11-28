import { perfumePool } from "@/lib/alternatives";
import { guidePrice, publicLead, publishedPerfumes, sharedAccordNames } from "@/lib/catalog";
import { joinFa, millionToman } from "@/lib/format";
import { inspirationIds } from "@/lib/inspiration";
import { perfumeHref, referenceHref } from "@/lib/nav";
import { remindsOfFor } from "@/lib/reminds-of";
import { getReference, referenceBottles } from "@/lib/references";
import type { Perfume } from "@/lib/types";

export type EcosystemItem = {
  key: string;
  kind: "original" | "rival" | "similar";
  badge: string;
  title: string;
  support: string;
  href: string;
  perfume?: Perfume;
};

export type PerfumeEcosystem = {
  /** عطر جستجو‌شده خودش دوپ است یا فقط مشابه‌ها دارد. */
  role: "dupe" | "standalone";
  roleLine: string | null;
  originals: EcosystemItem[];
  rivals: EcosystemItem[];
};

const RIVAL_LIMIT = 5;

/** اصل، دوپ‌های هم‌خانواده و مشابه‌های نزدیک برای یک نگاه سریع. */
export function perfumeEcosystem(perfume: Perfume, from: string): PerfumeEcosystem {
  const originals = originalsFor(perfume, from);
  const seen = new Set<string>([perfume.slug, ...originals.map((item) => item.key)]);
  const rivals: EcosystemItem[] = [];

  for (const sibling of siblingRivals(perfume)) {
    if (seen.has(sibling.slug)) continue;
    seen.add(sibling.slug);
    rivals.push({
      key: sibling.slug,
      kind: "rival",
      badge: "رقیب نزدیک",
      title: sibling.nameFa,
      support: rivalSupport(perfume, sibling),
      href: perfumeHref(sibling.slug, from),
      perfume: sibling,
    });
    if (rivals.length >= RIVAL_LIMIT) break;
  }

  if (rivals.length < RIVAL_LIMIT) {
    for (const similar of namedSimilars(perfume)) {
      if (seen.has(similar.slug)) continue;
      seen.add(similar.slug);
      rivals.push({
        key: similar.slug,
        kind: "similar",
        badge: "شبیه این",
        title: similar.nameFa,
        support: rivalSupport(perfume, similar),
        href: perfumeHref(similar.slug, from),
        perfume: similar,
      });
      if (rivals.length >= RIVAL_LIMIT) break;
    }
  }

  if (rivals.length < RIVAL_LIMIT) {
    for (const neighbor of perfumePool(perfume)) {
      if (seen.has(neighbor.slug)) continue;
      seen.add(neighbor.slug);
      rivals.push({
        key: neighbor.slug,
        kind: "similar",
        badge: "شبیه حس",
        title: neighbor.nameFa,
        support: rivalSupport(perfume, neighbor),
        href: perfumeHref(neighbor.slug, from),
        perfume: neighbor,
      });
      if (rivals.length >= RIVAL_LIMIT) break;
    }
  }

  const role: PerfumeEcosystem["role"] = originals.length > 0 ? "dupe" : "standalone";
  const roleLine =
    originals.length > 0
      ? `الهام از ${joinFa(originals.map((item) => item.title))}؛ شباهت حس بو است، نه همان محصول برند اصلی.`
      : rivals.length > 0
        ? "عطرهای نزدیک از نظر حس بو در کاتالوگ."
        : null;

  return { role, roleLine, originals, rivals };
}

/** خلاصهٔ متنی برای پاسخ دستیار وقتی اسم عطر جستجو می‌شود. */
export function perfumeBriefLines(perfume: Perfume): string[] {
  const from = `/perfume/${perfume.slug}`;
  const eco = perfumeEcosystem(perfume, from);
  const lines: string[] = [];

  if (eco.roleLine) lines.push(eco.roleLine);

  if (eco.originals.length > 0) {
    lines.push(`عطر اصلی: ${joinFa(eco.originals.map((item) => item.title))}.`);
  }

  if (eco.rivals.length > 0) {
    lines.push(`رقیب و شبیه: ${joinFa(eco.rivals.slice(0, 3).map((item) => item.title))}.`);
  }

  const topNotes = perfume.notes.filter((note) => note.layer === "top").map((note) => note.name);
  const midNotes = perfume.notes.filter((note) => note.layer === "middle").map((note) => note.name);
  const baseNotes = perfume.notes.filter((note) => note.layer === "base").map((note) => note.name);
  const noteBits: string[] = [];
  if (topNotes.length) noteBits.push(`بالا ${joinFa(topNotes.slice(0, 3))}`);
  if (midNotes.length) noteBits.push(`میانی ${joinFa(midNotes.slice(0, 3))}`);
  if (baseNotes.length) noteBits.push(`پایه ${joinFa(baseNotes.slice(0, 3))}`);
  if (noteBits.length) lines.push(`نوت‌ها: ${noteBits.join("؛ ")}.`);

  const offer = publicLead(perfume);
  if (offer) {
    lines.push(`قیمت فروشگاه از ${millionToman(offer.price)} در ${offer.shop}.`);
  } else {
    const range = catalogPriceRangeLabel(perfume);
    if (range) lines.push(`${range}؛ قیمت فروشگاه به‌روز ثبت نشده.`);
  }

  if (lines.length === 0 && perfume.why) lines.push(perfume.why);
  return lines;
}

export function catalogPriceRange(perfume: Perfume): { min: number; max: number } | null {
  const min = typeof perfume.priceMin === "number" && perfume.priceMin > 0 ? perfume.priceMin : null;
  const max = typeof perfume.priceMax === "number" && perfume.priceMax > 0 ? perfume.priceMax : null;
  if (min == null && max == null) {
    const guide = guidePrice(perfume);
    return guide == null ? null : { min: guide, max: guide };
  }
  if (min != null && max != null) return { min: Math.min(min, max), max: Math.max(min, max) };
  const sole = (min ?? max)!;
  return { min: sole, max: sole };
}

export function catalogPriceRangeLabel(perfume: Perfume): string | null {
  const range = catalogPriceRange(perfume);
  if (!range) return null;
  if (range.min === range.max) return `بازه حدود ${millionToman(range.min)}`;
  return `بازه حدود ${millionToman(range.min)} تا ${millionToman(range.max)}`;
}

function originalIds(perfume: Perfume): string[] {
  const ids = inspirationIds(perfume.inspiredBy);
  const links = perfume.remindsOf?.length ? perfume.remindsOf : remindsOfFor(perfume.slug);
  for (const link of links) {
    if (link.relation === "inspired" && !ids.includes(link.id)) ids.push(link.id);
  }
  return ids;
}

function originalsFor(perfume: Perfume, from: string): EcosystemItem[] {
  return originalIds(perfume)
    .map((id) => getReference(id))
    .filter((ref): ref is NonNullable<typeof ref> => Boolean(ref))
    .map((ref) => ({
      key: `ref-${ref.id}`,
      kind: "original" as const,
      badge: "عطر اصلی",
      title: ref.nameFa,
      support: ref.line?.trim() || ref.why?.trim() || "مرجع الهام در خانوادهٔ بو",
      href: referenceHref(ref.id, from),
    }));
}

function siblingRivals(perfume: Perfume): Perfume[] {
  const ids = originalIds(perfume);
  if (ids.length === 0) return [];
  const seen = new Set<string>();
  const out: Perfume[] = [];
  for (const id of ids) {
    for (const bottle of referenceBottles(id)) {
      if (bottle.slug === perfume.slug || seen.has(bottle.slug)) continue;
      seen.add(bottle.slug);
      out.push(bottle);
    }
  }
  return out.sort((a, b) => b.confidence - a.confidence || a.nameFa.localeCompare(b.nameFa, "fa"));
}

function namedSimilars(perfume: Perfume): Perfume[] {
  return perfume.similar
    .map((slug) => publishedPerfumes().find((item) => item.slug === slug))
    .filter((item): item is Perfume => Boolean(item));
}

function rivalSupport(source: Perfume, rival: Perfume) {
  const bits = [rival.brand];
  const shared = sharedAccordNames(source, rival);
  if (shared.length > 0) bits.push(`مشترک: ${joinFa(shared)}`);
  const offer = publicLead(rival);
  if (offer) bits.push(millionToman(offer.price));
  else {
    const range = catalogPriceRangeLabel(rival);
    if (range) bits.push(range);
  }
  return bits.join(" · ");
}
