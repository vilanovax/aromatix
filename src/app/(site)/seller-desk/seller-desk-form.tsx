"use client";

import { useState, useTransition } from "react";
import { requestMissingPerfume, upsertSellerOffer } from "@/app/seller-desk/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function SellerDeskForm({ defaultHref }: { defaultHref: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-6 space-y-4">
      <Card className="space-y-3 p-4">
        <h2 className="text-title font-semibold">ثبت / ویرایش قیمت</h2>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              setError(null);
              setMessage(null);
              const result = await upsertSellerOffer({
                perfumeSlug: form.get("perfumeSlug"),
                volumeMl: form.get("volumeMl"),
                condition: form.get("condition"),
                concentration: form.get("concentration"),
                fillMl: form.get("fillMl"),
                price: form.get("price"),
                stock: form.get("stock"),
                href: form.get("href"),
              });
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setMessage(result.message ?? "ذخیره شد.");
              event.currentTarget.reset();
            });
          }}
        >
          <label className="block text-label">
            شناسه عطر (slug)
            <Input name="perfumeSlug" required className="mt-1" dir="ltr" placeholder="khamrah" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-label">
              حجم (میل)
              <Input name="volumeMl" required type="number" className="mt-1" dir="ltr" defaultValue={100} />
            </label>
            <label className="block text-label">
              وضعیت
              <select name="condition" className="mt-1 flex min-h-11 w-full rounded-control border border-border bg-background px-3" defaultValue="sealed">
                <option value="sealed">پلمپ</option>
                <option value="tester">تستر</option>
                <option value="decant">دکانت</option>
                <option value="sample">سمپل</option>
              </select>
            </label>
          </div>
          <label className="block text-label">
            غلظت (اختیاری)
            <Input name="concentration" className="mt-1" placeholder="ادوپرفیوم" />
          </label>
          <label className="block text-label">
            حجم پر دکانت/سمپل
            <Input name="fillMl" type="number" className="mt-1" dir="ltr" defaultValue={0} />
          </label>
          <label className="block text-label">
            قیمت (تومان)
            <Input name="price" required type="number" className="mt-1" dir="ltr" />
          </label>
          <label className="block text-label">
            موجودی
            <select name="stock" className="mt-1 flex min-h-11 w-full rounded-control border border-border bg-background px-3" defaultValue="in_stock">
              <option value="in_stock">موجود</option>
              <option value="out_of_stock">ناموجود</option>
              <option value="unknown">نامشخص</option>
            </select>
          </label>
          <label className="block text-label">
            لینک
            <Input name="href" className="mt-1" dir="ltr" defaultValue={defaultHref} />
          </label>
          <Button type="submit" className="min-h-12 w-full" disabled={pending}>
            ذخیره قیمت
          </Button>
        </form>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="text-title font-semibold">عطر در کاتالوگ نیست؟</h2>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              setError(null);
              setMessage(null);
              const result = await requestMissingPerfume({ name: form.get("name"), note: form.get("note") });
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setMessage(result.message ?? "ثبت شد.");
              event.currentTarget.reset();
            });
          }}
        >
          <Input name="name" required placeholder="نام عطر" />
          <Input name="note" placeholder="توضیح کوتاه" />
          <Button type="submit" variant="outline" className="min-h-12 w-full" disabled={pending}>
            ارسال درخواست
          </Button>
        </form>
      </Card>

      {error ? <Alert variant="destructive">{error}</Alert> : null}
      {message ? <Alert variant="info">{message}</Alert> : null}
    </div>
  );
}
