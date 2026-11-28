import { currentUser } from "@/lib/auth/current";
import { db } from "@/prisma/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: "برای هشدار باید وارد شوی." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { variantId?: unknown; maxPrice?: unknown } | null;
  const variantId = typeof body?.variantId === "number" ? body.variantId : Number(body?.variantId);
  const maxPrice = typeof body?.maxPrice === "number" ? body.maxPrice : Number(body?.maxPrice);
  if (!Number.isFinite(variantId) || !Number.isFinite(maxPrice) || maxPrice <= 0) {
    return Response.json({ ok: false, error: "دادهٔ هشدار معتبر نیست." }, { status: 400 });
  }

  const variant = await db.orm.aroma.CatalogVariant.where((row) => row.id.eq(variantId)).first();
  if (!variant) return Response.json({ ok: false, error: "این کالا پیدا نشد." }, { status: 404 });

  const existing = await db.orm.aroma.PriceAlert.where((row) => row.userId.eq(user.id))
    .where((row) => row.variantId.eq(variantId))
    .first();
  if (existing) {
    await db.orm.aroma.PriceAlert.where((row) => row.id.eq(existing.id)).update({
      maxPrice: Math.round(maxPrice),
      active: true,
    });
  } else {
    await db.orm.aroma.PriceAlert.create({
      userId: user.id,
      variantId,
      maxPrice: Math.round(maxPrice),
      active: true,
    });
  }

  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
