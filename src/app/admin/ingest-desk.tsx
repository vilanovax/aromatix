"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { issueShopApiKey, resolveMatchRow, revokeShopApiKey, runOfferBackfill, setShopKind } from "@/app/admin/price-actions";
import { faNum } from "@/lib/format";

type MatchRow = {
  id: number;
  sellerSlug: string;
  rawPerfume: string;
  reason: string;
  createdAt: string;
};

type LogRow = {
  id: number;
  sellerSlug: string;
  mode: string;
  applied: number;
  unchanged: number;
  unmatched: number;
  held: number;
  skipped: number;
  createdAt: string;
};

type ShopRow = {
  slug: string;
  nameFa: string;
  kind: string;
  ingestChannel: string;
};

type KeyRow = {
  id: number;
  label: string;
  createdAt: string;
  revokedAt: string | null;
};

export function IngestDesk({
  matches,
  logs,
  shops,
  keysByShop,
}: {
  matches: MatchRow[];
  logs: LogRow[];
  shops: ShopRow[];
  keysByShop: Record<string, KeyRow[]>;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [tokenFlash, setTokenFlash] = useState<string | null>(null);
  const [selectedShop, setSelectedShop] = useState(shops[0]?.slug ?? "");
  const [label, setLabel] = useState("بات");

  function run(action: () => Promise<{ ok: boolean; error?: string; message?: string; token?: string }>) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setMessage(result.error ?? "انجام نشد.");
        return;
      }
      if (result.token) setTokenFlash(result.token);
      setMessage(result.message ?? "انجام شد.");
    });
  }

  return (
    <div className="space-y-6">
      {message ? <p className="text-body text-muted-foreground">{message}</p> : null}
      {tokenFlash ? (
        <Card className="p-4">
          <p className="text-label text-muted-foreground">کلید جدید (فقط یک‌بار):</p>
          <p className="mt-2 break-all font-mono text-body" dir="ltr">
            {tokenFlash}
          </p>
        </Card>
      ) : null}

      <Card className="space-y-3 p-4">
        <h2 className="text-title font-semibold">ابزارها</h2>
        <Button type="button" disabled={pending} onClick={() => run(() => runOfferBackfill())}>
          بک‌فیل از shops[] قدیمی
        </Button>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-label">
            فروشگاه
            <select
              className="mt-1 flex min-h-11 w-full rounded-control border border-border bg-background px-3"
              value={selectedShop}
              onChange={(event) => setSelectedShop(event.target.value)}
            >
              {shops.map((shop) => (
                <option key={shop.slug} value={shop.slug}>
                  {shop.nameFa}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-label">
            برچسب کلید
            <Input className="mt-1" value={label} onChange={(event) => setLabel(event.target.value)} />
          </label>
        </div>
        <Button
          type="button"
          disabled={pending || !selectedShop}
          onClick={() => run(() => issueShopApiKey({ slug: selectedShop, label }))}
        >
          صدور کلید API
        </Button>
        {selectedShop ? (
          <div className="space-y-2">
            <p className="text-label text-muted-foreground">کلیدهای {selectedShop}</p>
            <ul className="space-y-2">
              {(keysByShop[selectedShop] ?? []).map((key) => (
                <li key={key.id} className="flex items-center justify-between gap-3 text-label">
                  <span>
                    #{faNum(key.id)} {key.label || "بدون برچسب"} {key.revokedAt ? "· باطل" : "· فعال"}
                  </span>
                  {!key.revokedAt ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => run(() => revokeShopApiKey({ id: key.id, slug: selectedShop }))}
                    >
                      ابطال
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => run(() => setShopKind({ slug: selectedShop, kind: "instagram", ingestChannel: "bot" }))}
              >
                نوع: اینستا + بات
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => run(() => setShopKind({ slug: selectedShop, kind: "blogger", ingestChannel: "panel" }))}
              >
                نوع: بلاگر + پنل
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="p-4">
        <h2 className="text-title font-semibold">صف بدون تطبیق</h2>
        {matches.length === 0 ? (
          <p className="mt-3 text-body text-muted-foreground">مورد بازی نیست.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {matches.map((row) => (
              <li key={row.id} className="rounded-control border border-border p-3">
                <p className="text-body font-semibold">
                  {row.sellerSlug} · {row.rawPerfume}
                </p>
                <p className="mt-1 text-label text-muted-foreground">{row.reason}</p>
                <div className="mt-3 flex gap-2">
                  <Button type="button" size="sm" disabled={pending} onClick={() => run(() => resolveMatchRow({ id: row.id, status: "resolved" }))}>
                    حل شد
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() => run(() => resolveMatchRow({ id: row.id, status: "dismissed" }))}
                  >
                    رد
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-title font-semibold">لاگ اینجست</h2>
        <ul className="mt-3 space-y-2">
          {logs.map((log) => (
            <li key={log.id} className="text-label text-muted-foreground">
              {log.sellerSlug} · {log.mode} · اعمال {faNum(log.applied)} · بدون‌تطبیق {faNum(log.unmatched)} · نگه‌داشته{" "}
              {faNum(log.held)} · {new Date(log.createdAt).toLocaleString("fa-IR")}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
