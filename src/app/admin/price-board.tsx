import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import type { PriceBoard, PriceCell } from "@/lib/admin/price-board";
import { cn, faNum } from "@/lib/format";
import type { OfferStock } from "@/lib/types";
import { formatToman } from "@/lib/utils";

const STOCK_LABEL: Record<OfferStock, string> = {
  in_stock: "موجود",
  out_of_stock: "ناموجود",
  unknown: "تأیید نشده",
};

export function PriceBoardView({ board }: { board: PriceBoard }) {
  if (board.total === 0) {
    return <EmptyState title="هنوز قیمتی ثبت نشده" description="با فایل پایین، یا بعد از ساخت فروشگاه تست، قیمت هر عطر اینجا می‌آید." />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="text-title font-semibold">قیمت هر عطر</h2>
        <p className="text-label text-muted-foreground">
          {board.shown < board.total
            ? `${faNum(board.shown)} از ${faNum(board.total)} عطر`
            : `${faNum(board.total)} عطر در ${faNum(board.shops.length)} فروشگاه`}
        </p>
      </div>
      <p className="mt-1 text-pretty text-label text-muted-foreground">ارزان‌ترین قیمت موجود هر عطر با کادر مشخص شده.</p>
      <ul className="mt-3 grid gap-2">
        {board.rows.map((row) => (
          <li key={row.slug} className="rounded-surface border border-border bg-card p-3">
            <Link href={`/admin/perfumes/${row.slug}`} className="inline-flex min-h-11 items-center gap-2 hover:underline">
              <span className="text-body font-semibold">{row.nameFa}</span>
              {row.brand ? <span className="text-label text-muted-foreground">{row.brand}</span> : null}
            </Link>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {board.shops.map((shop) => {
                const cell = row.cells.find((item) => item.shopSlug === shop.slug);
                const cheap = cell != null && row.cheapest != null && cell.price === row.cheapest && cell.stock !== "out_of_stock";
                return (
                  <li key={shop.slug}>
                    <PriceCellView shop={shop.nameFa} cell={cell} cheap={cheap} />
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PriceCellView({ shop, cell, cheap }: { shop: string; cell: PriceCell | undefined; cheap: boolean }) {
  return (
    <div className={cn("flex min-h-11 flex-col justify-center rounded-control border px-2.5 py-2", cheap ? "border-primary bg-accent" : "border-border")}>
      <span className="truncate text-label text-muted-foreground">{shop}</span>
      <span className="truncate text-label font-medium tabular-nums">{cell ? formatToman(cell.price) : "—"}</span>
      <span className="truncate text-label text-muted-foreground">{cell ? STOCK_LABEL[cell.stock] : "بدون قیمت"}{cheap ? " · ارزان‌ترین" : ""}</span>
    </div>
  );
}
