import { offerAvailability } from "@/lib/offer-stock";
import type { OfferStock } from "@/lib/types";

export type IssuePerfume = {
  slug: string;
  nameFa: string;
  image?: string;
  longevity: number | null;
  sillage: number | null;
  confidence: number;
  similar: readonly string[];
  priceMin?: number | null;
  priceMax?: number | null;
  shops: readonly {
    shop: string;
    price: number;
    stock?: OfferStock;
    stockConfirmed: boolean;
    checkedAt?: string;
  }[];
};

export const LOW_CONFIDENCE = 0.75;
export const PRICE_STALE_MS = 21 * 24 * 60 * 60 * 1000;

export type IssuePart = "shops" | "scent" | "use" | "identity" | "links";

export const ISSUE_KINDS = [
  { id: "image", label: "بدون عکس", part: "identity" },
  { id: "longevity", label: "ماندگاری خالی", part: "use" },
  { id: "sillage", label: "پخش بو خالی", part: "use" },
  { id: "confidence", label: "اطمینان پایین", part: "use" },
  { id: "similar", label: "مشابه ناموجود", part: "links" },
  { id: "price", label: "بدون قیمت", part: "links" },
  { id: "stock", label: "موجودی تأیید نشده", part: "shops" },
  { id: "out", label: "ناموجود", part: "shops" },
  { id: "stale", label: "قیمت کهنه", part: "shops" },
] as const;

export type IssueKind = (typeof ISSUE_KINDS)[number]["id"];

const KIND_PART = Object.fromEntries(ISSUE_KINDS.map((kind) => [kind.id, kind.part])) as Record<IssueKind, IssuePart>;
const KIND_LABEL = Object.fromEntries(ISSUE_KINDS.map((kind) => [kind.id, kind.label])) as Record<IssueKind, string>;

export type CatalogIssue = {
  slug: string;
  nameFa: string;
  kind: IssueKind;
  label: string;
  detail: string;
  part: IssuePart;
};

export function catalogIssues(perfumes: readonly IssuePerfume[]): CatalogIssue[] {
  const slugs = new Set(perfumes.map((perfume) => perfume.slug));
  const issues: CatalogIssue[] = [];

  for (const perfume of perfumes) {
    const push = (kind: IssueKind, detail = "") =>
      issues.push({
        slug: perfume.slug,
        nameFa: perfume.nameFa,
        kind,
        label: KIND_LABEL[kind],
        detail,
        part: KIND_PART[kind],
      });
    if (!perfume.image) push("image");
    if (perfume.longevity == null) push("longevity");
    if (perfume.sillage == null) push("sillage");
    if (perfume.confidence < LOW_CONFIDENCE) push("confidence");
    for (const similar of perfume.similar) {
      if (!slugs.has(similar)) push("similar", similar);
    }
    const hasShopPrice = perfume.shops.some((shop) => shop.price > 0);
    const hasRange =
      (typeof perfume.priceMin === "number" && perfume.priceMin > 0) ||
      (typeof perfume.priceMax === "number" && perfume.priceMax > 0);
    if (!hasShopPrice && !hasRange) push("price");
    for (const shop of perfume.shops) {
      const stock = offerAvailability(shop);
      if (stock === "unknown") push("stock", shop.shop);
      if (stock === "out_of_stock") push("out", shop.shop);
      if (!shop.checkedAt) continue;
      const time = Date.parse(shop.checkedAt);
      if (!Number.isNaN(time) && Date.now() - time > PRICE_STALE_MS) push("stale", shop.shop);
    }
  }

  return issues;
}

export function formatCheckedOn(date: Date) {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Tehran",
  }).format(date);
}
