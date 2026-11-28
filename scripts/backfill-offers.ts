/**
 * بک‌فیل قیمت نرمال از `document.shops[]`.
 *
 * به‌خاطر `server-only` این اسکریپت CLI مستقیم را پشتیبانی نمی‌کند.
 * از میز ادمین اجرا کن: `/admin/shops/ingest` → «بک‌فیل از shops[] قدیمی»
 * یا اولین بارگذاری `/price/p/[slug]` که `ensureOfferBackfill` را صدا می‌زند.
 */
console.log("از /admin/shops/ingest دکمهٔ بک‌فیل را بزن.");
process.exit(0);
