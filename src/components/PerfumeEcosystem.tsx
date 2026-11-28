"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PerfumePhoto } from "@/components/Bottle";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { perfumeEcosystem, type EcosystemItem } from "@/lib/perfume-ecosystem";
import type { Perfume } from "@/lib/types";

export function PerfumeEcosystem({ perfume, from }: { perfume: Perfume; from: string }) {
  const eco = perfumeEcosystem(perfume, from);
  if (eco.originals.length === 0 && eco.rivals.length === 0) return null;

  return (
    <section id="ecosystem" className="mt-8 scroll-mt-4" aria-labelledby="ecosystem-title">
      <h2 id="ecosystem-title" className="text-title font-semibold">
        {eco.role === "dupe" ? "عطر اصلی و رقیب‌ها" : "رقیب و مشابه‌ها"}
      </h2>
      {eco.roleLine ? (
        <p className="mt-2 text-pretty text-body text-muted-foreground">{eco.roleLine}</p>
      ) : null}

      {eco.originals.length > 0 ? (
        <div className="mt-4">
          <h3 className="text-label text-muted-foreground">عطر اصلی</h3>
          <ul className="mt-2 flex flex-col gap-3">
            {eco.originals.map((item) => (
              <li key={item.key}>
                <EcoCard item={item} emphasize />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {eco.rivals.length > 0 ? (
        <div className={eco.originals.length > 0 ? "mt-5" : "mt-4"}>
          <h3 className="text-label text-muted-foreground">
            {eco.role === "dupe" ? "رقیب‌های نزدیک در ایران" : "شبیه این در کاتالوگ"}
          </h3>
          <ul className="mt-2 flex flex-col gap-3">
            {eco.rivals.map((item) => (
              <li key={item.key}>
                <EcoCard item={item} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function EcoCard({ item, emphasize = false }: { item: EcosystemItem; emphasize?: boolean }) {
  return (
    <Card className={emphasize ? "border-brand bg-secondary p-0" : "p-0"}>
      <Link
        href={item.href}
        className="flex min-h-16 items-center gap-3 p-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {item.perfume ? (
          <PerfumePhoto
            perfume={item.perfume}
            sizes="thumb"
            alt=""
            className="h-14 w-12 shrink-0 rounded-control"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-14 w-12 shrink-0 items-center justify-center rounded-control bg-secondary text-label font-semibold text-muted-foreground"
          >
            اصل
          </span>
        )}
        <span className="min-w-0 flex-1 text-start">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-body font-semibold">{item.title}</span>
            <Badge variant="secondary" className="rounded-full bg-secondary px-3">
              {item.badge}
            </Badge>
          </span>
          <span className="mt-1 block text-pretty text-label text-muted-foreground">{item.support}</span>
        </span>
        <ChevronLeft strokeWidth={1.5} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </Card>
  );
}
