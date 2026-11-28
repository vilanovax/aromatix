"use client";

import { useState, useTransition } from "react";
import { setShopKind, setShopOwnerByPhone } from "@/app/admin/price-actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { faNum } from "@/lib/format";

export type ShopOwnerInfo = {
  id: number;
  name: string;
  phone: string;
} | null;

export function ShopOwnerCard({
  slug,
  kind,
  ingestChannel,
  owner,
}: {
  slug: string;
  kind: string;
  ingestChannel: string;
  owner: ShopOwnerInfo;
}) {
  const [phone, setPhone] = useState(owner?.phone ?? "");
  const [shopKind, setShopKindState] = useState(kind || "online");
  const [channel, setChannel] = useState(ingestChannel || "manual");
  const [currentOwner, setCurrentOwner] = useState(owner);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function saveOwner(nextPhone: string) {
    startTransition(async () => {
      setError(null);
      setMessage(null);
      const result = await setShopOwnerByPhone({ slug, phone: nextPhone });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCurrentOwner(result.owner ?? null);
      if (result.owner) setPhone(result.owner.phone);
      else setPhone("");
      setMessage(result.message ?? "ذخیره شد.");
    });
  }

  function saveMeta() {
    startTransition(async () => {
      setError(null);
      setMessage(null);
      const result = await setShopKind({
        slug,
        kind: shopKind,
        ingestChannel: channel,
        ownerUserId: currentOwner?.id ?? null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(result.message ?? "ذخیره شد.");
    });
  }

  return (
    <Card className="grid gap-4 p-4 sm:p-5">
      <div>
        <h2 className="text-title font-semibold">مالک پنل فروشنده</h2>
        <p className="mt-1 text-pretty text-label text-muted-foreground">
          موبایل همان حسابی که در سایت ثبت‌نام کرده. بعد از وصل شدن، از{" "}
          <span dir="ltr" className="font-medium">
            /seller-desk
          </span>{" "}
          قیمت می‌زند.
        </p>
      </div>

      {currentOwner ? (
        <Alert variant="info" title={`مالک فعلی: ${currentOwner.name}`}>
          موبایل {currentOwner.phone} · شناسه {faNum(currentOwner.id)}
        </Alert>
      ) : (
        <Alert variant="warning" title="مالکی وصل نیست">
          تا وقتی موبایل یک کاربر ثبت‌شده را ذخیره نکنی، پنل فروشنده برای کسی باز نمی‌شود.
        </Alert>
      )}

      <Field label="موبایل مالک" htmlFor="shop-owner-phone" hint="۱۱ رقم، با ۰۹. خالی بگذار و برداشتن را بزن تا مالک قطع شود.">
        <Input
          id="shop-owner-phone"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          placeholder="09123456789"
          onChange={(event) => setPhone(event.target.value)}
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="md" disabled={pending} onClick={() => saveOwner(phone)}>
          {pending ? "در حال ذخیره" : "وصل کردن مالک"}
        </Button>
        <Button type="button" size="md" variant="outline" disabled={pending || !currentOwner} onClick={() => saveOwner("")}>
          برداشتن مالک
        </Button>
      </div>

      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <Field label="نوع فروشنده" htmlFor="shop-kind">
          <select
            id="shop-kind"
            className="mt-0 flex min-h-11 w-full rounded-control border border-border bg-background px-3"
            value={shopKind}
            onChange={(event) => setShopKindState(event.target.value)}
          >
            <option value="online">فروشگاه آنلاین</option>
            <option value="instagram">فروشنده اینستاگرامی</option>
            <option value="blogger">بلاگر فروشنده</option>
            <option value="decant">فروشنده دکانت</option>
          </select>
        </Field>
        <Field label="کانال تغذیه قیمت" htmlFor="shop-ingest">
          <select
            id="shop-ingest"
            className="mt-0 flex min-h-11 w-full rounded-control border border-border bg-background px-3"
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
          >
            <option value="manual">دستی (ادمین)</option>
            <option value="bot">بات / API</option>
            <option value="panel">پنل فروشنده</option>
          </select>
        </Field>
      </div>
      <Button type="button" size="md" variant="outline" disabled={pending} onClick={saveMeta}>
        ذخیره نوع و کانال
      </Button>

      {error ? (
        <Alert variant="destructive" role="alert">
          {error}
        </Alert>
      ) : null}
      {message ? <Alert variant="success">{message}</Alert> : null}
    </Card>
  );
}
