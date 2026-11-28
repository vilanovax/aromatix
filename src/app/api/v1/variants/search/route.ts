import { allPerfumes } from "@/lib/catalog";
import { loadCatalog } from "@/lib/catalog-server";
import { resolveSellerFromApiKey } from "@/lib/price/api-key";
import { buildSkuKey, conditionLabel } from "@/lib/price/sku";
import { currentUser } from "@/lib/auth/current";
import { db } from "@/prisma/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type VariantHit = {
  variantId: number | null;
  perfumeSlug: string;
  nameFa: string;
  nameEn: string;
  volumeMl: number;
  condition: "sealed" | "tester" | "decant" | "sample";
  conditionLabel: string;
  concentration: string;
  fillMl: number;
  skuKey: string;
};

export async function GET(request: Request) {
  const auth = await resolveSellerFromApiKey(request.headers.get("authorization"));
  const user = auth ? null : await currentUser();
  if (!auth && !user) {
    return Response.json({ ok: false, error: "ورود لازم است." }, { status: 401, headers: { "cache-control": "no-store" } });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return Response.json({ ok: true, results: [] }, { headers: { "cache-control": "no-store" } });
  }

  await loadCatalog();
  const needle = q.toLowerCase();
  const perfumes = allPerfumes()
    .filter((perfume) => {
      const hay = [perfume.slug, perfume.nameFa, perfume.nameEn, perfume.brand, ...(perfume.aliases ?? [])].join(" ").toLowerCase();
      return hay.includes(needle);
    })
    .slice(0, 20);

  const variants = perfumes.length
    ? await db.orm.aroma.CatalogVariant.where((row) => row.perfumeSlug.in(perfumes.map((item) => item.slug))).all()
    : [];
  const byPerfume = new Map<string, typeof variants>();
  for (const variant of variants) {
    const list = byPerfume.get(variant.perfumeSlug) ?? [];
    list.push(variant);
    byPerfume.set(variant.perfumeSlug, list);
  }

  const results: VariantHit[] = [];
  for (const perfume of perfumes) {
    const rows = byPerfume.get(perfume.slug);
    if (rows && rows.length > 0) {
      for (const variant of rows) {
        results.push({
          variantId: variant.id,
          perfumeSlug: perfume.slug,
          nameFa: perfume.nameFa,
          nameEn: perfume.nameEn,
          volumeMl: variant.volumeMl,
          condition: variant.condition,
          conditionLabel: conditionLabel(variant.condition),
          concentration: variant.concentration,
          fillMl: variant.fillMl,
          skuKey: variant.skuKey,
        });
      }
      continue;
    }
    const volumeMl = perfume.volumeMl && perfume.volumeMl > 0 ? perfume.volumeMl : 100;
    results.push({
      variantId: null,
      perfumeSlug: perfume.slug,
      nameFa: perfume.nameFa,
      nameEn: perfume.nameEn,
      volumeMl,
      condition: "sealed",
      conditionLabel: conditionLabel("sealed"),
      concentration: perfume.concentration ?? "",
      fillMl: 0,
      skuKey: buildSkuKey({
        perfumeSlug: perfume.slug,
        concentration: perfume.concentration,
        volumeMl,
        condition: "sealed",
      }),
    });
  }

  return Response.json({ ok: true, results }, { headers: { "cache-control": "no-store" } });
}
