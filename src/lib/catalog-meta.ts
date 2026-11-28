/** Light catalog constants safe for client bundles. Keep seed data out of this file. */

export const OCCASIONS = [
  { id: "night", label: "مهمانی شب" },
  { id: "office", label: "محل کار" },
  { id: "date", label: "قرار" },
  { id: "daily", label: "هر روز" },
  { id: "sport", label: "ورزش و فضای باز" },
] as const;

export const SEASONS = [
  { id: "summer", label: "تابستان و گرما", short: "تابستان" },
  { id: "winter", label: "زمستان و سرما", short: "زمستان" },
  { id: "mild", label: "هوای معتدل", short: "هوای معتدل" },
  { id: "all", label: "همهٔ فصل‌ها", short: "همهٔ فصل‌ها" },
] as const;

export const REFERENCES = [
  { id: "sauvage", label: "ساواج" },
  { id: "aventus", label: "اونتوس" },
  { id: "angels", label: "آنجلز شیر" },
  { id: "none", label: "هیچ‌کدام" },
] as const;

export type Brand = {
  slug: string;
  nameFa: string;
  nameEn: string;
  description: string;
  logo: string;
  website: string;
  instagram: string;
  active: boolean;
};

export function occasionLabel(id: string) {
  return OCCASIONS.find((item) => item.id === id)?.label ?? id;
}

export function seasonShort(id: string) {
  return SEASONS.find((item) => item.id === id)?.short ?? id;
}

export function referenceLabel(id: string | null) {
  return REFERENCES.find((item) => item.id === id)?.label ?? null;
}
