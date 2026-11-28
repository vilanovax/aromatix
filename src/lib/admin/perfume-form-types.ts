import type { Brand } from "@/lib/catalog-meta";

export type PerfumeFormOption = {
  value: string;
  label: string;
  haystack: string;
};

export type PerfumeFormBrand = Pick<Brand, "slug" | "nameFa" | "active">;

export type PerfumeFormPeer = {
  slug: string;
  nameFa: string;
  brand: string;
};
