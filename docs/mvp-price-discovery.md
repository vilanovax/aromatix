# MVP — Price Discovery (یک اپ)

نام محصول در UI/سند: **Centia Price** (سطح قیمت). کد و دامنه فعلی: **آروما**. دو ورودی در یک اپ:

| ورودی | مسیر | شغل کاربر |
|-------|------|-----------|
| Discover | `/` و دستیار | چه عطری بخرم؟ |
| Price | `/price` | از کجا و چند بخرم؟ |

فاز ۹۰ روزه اول روی Price Discovery است؛ دستیار پل نازک دارد، نه محصول موازی.

## Definition of Done (۹۰ روز)

1. کاربر به صفحهٔ قیمت یک عطر برسد و پیشنهادهای زنده ببیند.
2. بات با `POST /api/v1/ingest/offers` و API key قیمت را push کند.
3. فروشنده‌های لیست‌شده از پنل خود قیمت/موجودی را ویرایش کنند.
4. کاربر «ناموجود» یا «قیمت غلط» گزارش دهد؛ صف ادمین ببیند.
5. SEO پایه روی صفحات price/برند ایندکس‌پذیر باشد.
6. از صفحهٔ قیمت، CTA به دستیار («مناسب سلیقه من؟») بدون شلوغ‌کردن UX خرید.

## موجودیت‌ها

### CatalogVariant

شناسهٔ SKU خرید: `perfumeSlug` + غلظت + `volumeMl` + `condition` (`sealed|tester|decant|sample`) + `fillMl` اختیاری.  
`skuKey` یکتا: `{slug}|{concentration}|{volumeMl}|{condition}|{fillMl||0}`

### CatalogOffer

یک پیشنهاد فروشنده برای یک variant: قیمت، موجودی، لینک، `checkedAt`، `source` (`bot|panel|admin|report`)، `active`.  
یکتایی منطقی: `(sellerSlug, variantId)` برای ردیف‌های فعال.

### CatalogShop (گسترش)

- `kind`: `online|instagram|blogger|decant`
- `ingestChannel`: `bot|panel|manual`
- اینستا/تلگرام از قبل موجود است

### SellerApiKey

توکن hashed برای ingest بات؛ قابل ابطال.

### OfferMatchQueue

ردیف‌های ingest که به perfume/variant نچسبیده‌اند.

### OfferIngestLog

خلاصهٔ هر batch ingest برای ادمین.

### PriceAlert (ماه ۳)

کاربر + variant + آستانهٔ قیمت.

## قرارداد ingest

### `POST /api/v1/ingest/offers`

**Auth:** `Authorization: Bearer <api_key>`

**Body (JSON):**

```json
{
  "mode": "patch",
  "shop": "store-a",
  "acceptJumps": false,
  "rows": [
    {
      "perfume": "dior-sauvage-edp",
      "volumeMl": 100,
      "condition": "sealed",
      "concentration": "EDP",
      "fillMl": null,
      "price": 12400000,
      "stock": "in_stock",
      "href": "https://example.com/p/1",
      "checkedAt": "2026-11-25T08:00:00.000Z"
    }
  ]
}
```

- `mode`: `patch` (پیش‌فرض) یا `snapshot` (ردیف‌های غایب همان فروشنده → `unknown`)
- `shop`: slug فروشگاه؛ اگر در ردیف نباشد اجباری است
- پرش قیمت ≥ ۴۰٪ بدون `acceptJumps` در `held` می‌ماند
- CSV هم پذیرفته می‌شود (ستون‌ها: shop,perfume,volumeMl,condition,concentration,fillMl,price,stock,href,checkedAt)

**پاسخ ۲۰۰:**

```json
{
  "ok": true,
  "report": {
    "applied": 3,
    "unchanged": 1,
    "unmatched": 2,
    "held": [],
    "skipped": [{ "line": 4, "reason": "قیمت معتبر نیست." }],
    "shops": ["store-a"]
  }
}
```

`unmatched` ردیف‌هایی هستند که perfume/variant resolve نشدند و به صف match می‌روند.

### `GET /api/v1/variants/search?q=`

جست‌وجوی سبک variant برای بات/پنل (Bearer یا session فروشنده).

## بک‌لاگ

### P0

- سند + قرارداد ingest
- جداول Variant / Offer / ApiKey / MatchQueue / IngestLog
- مهاجرت از `document.shops[]`
- API key ingest
- صفحات `/price` و `/price/p/[slug]`
- Adapter خواندن برای Market/Sheet

### P1

- پنل `/seller-desk`
- صفحهٔ عمومی `/seller/[slug]`
- گزارش `out_of_stock` / `wrong_price` / `wrong_match`
- SEO: metadata، sitemap، JSON-LD Product/Offer

### P2

- هشدار کاهش قیمت
- بج تازگی ≤۲۴س
- جایگاه اسپانسر با برچسب شفاف
- «از X تومان» روی کارت دستیار

## داخل / خارج اسکوپ ۹۰ روز

**داخل:** یک اپ، Price-first سطح `/price`، بات+پنل، گزارش، SEO پایه، پل دستیار.

**خارج:** دو برند/دو اپ استور، Fragrantica کامل، escrow، affiliate پیچیده، کراول شکنندهٔ اینستا به‌جای پنل، تاریخچهٔ قیمت پیچیده، ضمانت اصالت حقوقی.

## ترتیب ساخت

1. سند (همین فایل) + پاراگراف PRODUCT  
2. Migration + بک‌فیل  
3. موتور ingest + `/api/v1/ingest/offers`  
4. UI `/price`  
5. ادمین match/keys  
6. پنل فروشنده + SEO  
7. حلقهٔ ماه ۳ (هشدار، اسپانسر، قیمت روی کارت)
