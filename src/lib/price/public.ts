import { listedPrice, publicLead, shownOffers } from "@/lib/catalog";
import { freshnessLabel, offerIsFresh, volumeLabel } from "@/lib/price/labels";
import { conditionLabel, shopKindLabel } from "@/lib/price/sku";
import type { OfferCondition, Perfume, ShopOffer } from "@/lib/types";
import { faNum, millionToman } from "@/lib/format";

export type PriceSort = "cheapest" | "fresh";

export function filterOffers(
  offers: ShopOffer[],
  filters: { volumeMl?: number | null; condition?: OfferCondition | null },
) {
  return offers.filter((offer) => {
    if (filters.volumeMl != null && offer.volumeMl != null && offer.volumeMl !== filters.volumeMl) return false;
    if (filters.condition && offer.condition && offer.condition !== filters.condition) return false;
    if (filters.condition && !offer.condition && filters.condition !== "sealed") return false;
    return true;
  });
}

export function sortOffers(offers: ShopOffer[], sort: PriceSort) {
  const copy = [...offers];
  if (sort === "fresh") {
    return copy.sort((a, b) => {
      if (a.sponsored !== b.sponsored) return a.sponsored ? -1 : 1;
      const at = a.checkedAt ? Date.parse(a.checkedAt) : 0;
      const bt = b.checkedAt ? Date.parse(b.checkedAt) : 0;
      return bt - at || a.price - b.price;
    });
  }
  return copy.sort((a, b) => {
    if (a.sponsored !== b.sponsored) return a.sponsored ? -1 : 1;
    return a.price - b.price || (b.checkedAt ? Date.parse(b.checkedAt) : 0) - (a.checkedAt ? Date.parse(a.checkedAt) : 0);
  });
}

export function availableVolumes(offers: ShopOffer[]) {
  const set = new Set<number>();
  for (const offer of offers) {
    if (typeof offer.volumeMl === "number" && offer.volumeMl > 0) set.add(offer.volumeMl);
  }
  return [...set].sort((a, b) => a - b);
}

export function availableConditions(offers: ShopOffer[]) {
  const set = new Set<OfferCondition>();
  for (const offer of offers) {
    if (offer.condition) set.add(offer.condition);
  }
  if (set.size === 0 && offers.length > 0) set.add("sealed");
  return [...set];
}

export function priceFromLabel(perfume: Perfume) {
  const lead = publicLead(perfume);
  if (lead) return `از ${millionToman(lead.price)}`;
  const guide = listedPrice(perfume);
  if (guide) return `حدود ${millionToman(guide)}`;
  return "قیمت به‌زودی";
}

export function offerCountLabel(count: number) {
  return `${faNum(count)} پیشنهاد فروش`;
}

export function sellerLine(offer: ShopOffer) {
  return shopKindLabel(offer.shopKind ?? "online");
}

export function offerMetaLine(offer: ShopOffer) {
  const parts = [freshnessLabel(offer)];
  if (offer.volumeMl) parts.unshift(volumeLabel(offer.volumeMl));
  if (offer.condition) parts.splice(1, 0, conditionLabel(offer.condition));
  return parts.join(" · ");
}

export function perfumeMarketOffers(perfume: Perfume) {
  return shownOffers(perfume);
}

export { offerIsFresh, conditionLabel, volumeLabel };
