import { resolveSellerFromApiKey } from "@/lib/price/api-key";
import { backfillOffersFromDocuments } from "@/lib/price/backfill";
import { commitNormalizedOfferFeed, feedTextFromBody } from "@/lib/price/ingest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await resolveSellerFromApiKey(request.headers.get("authorization"));
  if (!auth) {
    return Response.json({ ok: false, error: "کلید API معتبر نیست." }, { status: 401, headers: { "cache-control": "no-store" } });
  }

  await backfillOffersFromDocuments().catch((error) => console.error(error));

  const url = new URL(request.url);
  const contentType = request.headers.get("content-type") ?? "";
  let text = "";
  let mode = url.searchParams.get("mode") ?? undefined;
  let shop = url.searchParams.get("shop") ?? auth.sellerSlug;
  let acceptJumps: boolean | undefined = url.searchParams.get("acceptJumps") === "1" ? true : url.searchParams.has("acceptJumps") ? false : undefined;

  if (contentType.includes("application/json")) {
    const body = await request.json().catch(() => null);
    if (body && typeof body === "object" && !Array.isArray(body)) {
      const record = body as Record<string, unknown>;
      if (typeof record.mode === "string") mode = record.mode;
      if (typeof record.shop === "string") shop = record.shop;
      if (typeof record.acceptJumps === "boolean") acceptJumps = record.acceptJumps;
      text = feedTextFromBody(body);
    } else {
      text = feedTextFromBody(body);
    }
  } else {
    text = await request.text();
  }

  if (shop && shop !== auth.sellerSlug) {
    return Response.json(
      { ok: false, error: "این کلید فقط برای فروشگاه خودش قیمت می‌فرستد." },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }

  const result = await commitNormalizedOfferFeed({
    text,
    mode,
    shop: auth.sellerSlug,
    acceptJumps,
    source: "bot",
  });
  const status = result.ok ? 200 : 400;
  return Response.json(result, { status, headers: { "cache-control": "no-store" } });
}
