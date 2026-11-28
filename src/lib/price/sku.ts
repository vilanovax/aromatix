import type { OfferCondition } from "@/lib/types";

export const OFFER_CONDITIONS: OfferCondition[] = ["sealed", "tester", "decant", "sample"];

export function isOfferCondition(value: string): value is OfferCondition {
  return OFFER_CONDITIONS.includes(value as OfferCondition);
}

export function conditionLabel(condition: OfferCondition) {
  switch (condition) {
    case "sealed":
      return "پلمپ";
    case "tester":
      return "تستر";
    case "decant":
      return "دکانت";
    case "sample":
      return "سمپل";
  }
}

export function shopKindLabel(kind: string) {
  switch (kind) {
    case "instagram":
      return "فروشنده اینستاگرامی";
    case "blogger":
      return "بلاگر فروشنده";
    case "decant":
      return "فروشنده دکانت";
    default:
      return "فروشگاه آنلاین";
  }
}

export function normalizeConcentration(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildSkuKey(input: {
  perfumeSlug: string;
  concentration?: string | null;
  volumeMl: number;
  condition: OfferCondition;
  fillMl?: number | null;
}) {
  const concentration = normalizeConcentration(input.concentration);
  const fillMl = input.fillMl && input.fillMl > 0 ? input.fillMl : 0;
  return `${input.perfumeSlug}|${concentration}|${input.volumeMl}|${input.condition}|${fillMl}`;
}
