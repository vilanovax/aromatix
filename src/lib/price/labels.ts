import { faNum } from "@/lib/format";
import { conditionLabel } from "@/lib/price/sku";
import type { OfferCondition, ShopOffer } from "@/lib/types";

export function volumeLabel(ml: number) {
  return `${faNum(ml)} میل`;
}

export function variantChipLabel(input: { volumeMl: number; condition: OfferCondition; fillMl?: number }) {
  const volume = input.fillMl && input.fillMl > 0 ? `${faNum(input.fillMl)} میل پر` : volumeLabel(input.volumeMl);
  return `${volume} · ${conditionLabel(input.condition)}`;
}

export function offerIsFresh(offer: ShopOffer, withinHours = 24) {
  if (!offer.checkedAt) return false;
  const at = Date.parse(offer.checkedAt);
  if (!Number.isFinite(at)) return false;
  return Date.now() - at <= withinHours * 60 * 60 * 1000;
}

export function freshnessLabel(offer: ShopOffer) {
  if (offerIsFresh(offer, 24)) return "بررسی در ۲۴ ساعت";
  if (!offer.checkedAt) return "زمان بررسی نامشخص";
  return offer.checkedOn || "زمان بررسی نامشخص";
}
