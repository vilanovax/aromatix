import type { Metadata } from "next";
import Link from "next/link";
import { IngestDesk } from "@/app/admin/ingest-desk";
import { guardSection } from "@/lib/auth/admin";
import { faNum } from "@/lib/format";
import { db } from "@/prisma/db";

export const metadata: Metadata = { title: "اینجست قیمت · مدیریت سنتیا" };

export default async function IngestAdminPage() {
  await guardSection("shops");
  const [openCount, matches, logs, shops, keys] = await Promise.all([
    db.orm.aroma.OfferMatchQueue.where((row) => row.status.eq("open")).aggregate((aggregate) => ({
      total: aggregate.count(),
    })),
    db.orm.aroma.OfferMatchQueue.where((row) => row.status.eq("open"))
      .orderBy((row) => row.createdAt.desc())
      .limit(50)
      .select("id", "sellerSlug", "rawPerfume", "reason", "createdAt")
      .all(),
    db.orm.aroma.OfferIngestLog.orderBy((row) => row.createdAt.desc())
      .limit(30)
      .select("id", "sellerSlug", "mode", "applied", "unchanged", "unmatched", "held", "skipped", "createdAt")
      .all(),
    db.orm.aroma.CatalogShop.orderBy((row) => row.nameFa.asc()).select("slug", "nameFa", "kind", "ingestChannel").all(),
    db.orm.aroma.SellerApiKey.orderBy((row) => row.createdAt.desc())
      .select("id", "sellerSlug", "label", "createdAt", "revokedAt")
      .all(),
  ]);

  const keysByShop: Record<string, typeof keys> = {};
  for (const key of keys) {
    const bucket = keysByShop[key.sellerSlug] ?? [];
    bucket.push(key);
    keysByShop[key.sellerSlug] = bucket;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-display font-bold">اینجست و تطبیق</h1>
        <p className="mt-2 text-body text-muted-foreground">
          صف ردیف‌های بدون تطبیق، لاگ بات، و کلید API فروشنده‌ها. {faNum(openCount.total)} مورد باز.
        </p>
        <p className="mt-2 text-label">
          <Link href="/admin/shops/prices" className="underline-offset-4 hover:underline">
            میز قیمت CSV
          </Link>
        </p>
      </div>
      <IngestDesk
        matches={matches}
        logs={logs}
        shops={shops.map((shop) => ({
          slug: shop.slug,
          nameFa: shop.nameFa,
          kind: shop.kind ?? "online",
          ingestChannel: shop.ingestChannel ?? "manual",
        }))}
        keysByShop={keysByShop}
      />
    </div>
  );
}
