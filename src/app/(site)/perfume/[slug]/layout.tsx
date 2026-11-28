import type { Metadata } from "next";
import { loadPerfumeBySlug } from "@/lib/catalog-perfume";
import { joinFa } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";
import { plainScentLine } from "@/lib/plain-scent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const perfume = await loadPerfumeBySlug(decodeURIComponent(slug));
  if (!perfume) {
    return pageMeta("عطر", "این عطر در کاتالوگ سنتیا نیست.");
  }
  const aliases = (perfume.aliases ?? []).filter(Boolean).slice(0, 4);
  const aka = aliases.length > 0 ? ` نام‌های دیگر: ${joinFa(aliases)}.` : "";
  const plain = plainScentLine(perfume) ?? perfume.why;
  return pageMeta(
    `${perfume.nameFa} از ${perfume.brand}`,
    `${plain} عطر اصلی و رقیب‌ها، نوت‌ها، و قیمت فروشگاه‌های ایران.${aka}`,
  );
}

export default function PerfumeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
