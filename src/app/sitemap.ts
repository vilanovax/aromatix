import type { MetadataRoute } from "next";
import { allBrands, allPerfumes, allShops } from "@/lib/catalog";
import { loadCatalog } from "@/lib/catalog-server";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://centia.ir";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await loadCatalog().catch(() => null);
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/price`, lastModified: now, changeFrequency: "hourly", priority: 0.95 },
    { url: `${SITE}/brands`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
  ];

  const perfumeRoutes = allPerfumes().flatMap((perfume) => [
    {
      url: `${SITE}/perfume/${perfume.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${SITE}/price/p/${perfume.slug}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.9,
    },
  ]);

  const brandRoutes = allBrands().map((brand) => ({
    url: `${SITE}/brands/${brand.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const sellerRoutes = allShops()
    .filter((shop) => shop.active)
    .map((shop) => ({
      url: `${SITE}/seller/${shop.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.75,
    }));

  return [...staticRoutes, ...perfumeRoutes, ...brandRoutes, ...sellerRoutes];
}
