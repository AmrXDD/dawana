import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { THERAPEUTIC_AREAS } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/types";

/** The product card grid used by /products and each therapeutic area page. */
export default function ProductGrid({
  products,
  className,
  headingLevel: Heading = "h2",
}: {
  products: Product[];
  className?: string;
  headingLevel?: "h2" | "h3";
}) {
  return (
    <Reveal stagger each={0.05} className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {products.map((p) => (
        <Link
          key={p.id}
          href={`/products/${p.slug}`}
          className="group relative flex flex-col overflow-hidden rounded-card border border-[color:var(--color-hairline)] bg-paper-pure/70 backdrop-blur-[2px] transition-[border-color,box-shadow] duration-500 hover:border-mint-400 hover:shadow-[0_24px_50px_-30px_rgba(3,90,81,0.45)]"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-mint-50 to-paper">
            {p.image_url ? (
              <Image
                src={p.image_url}
                alt={p.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
            ) : (
              <Image
                src="/brand/dawana-monogram.png"
                alt=""
                aria-hidden="true"
                width={703}
                height={799}
                className="absolute left-1/2 top-1/2 w-20 -translate-x-1/2 -translate-y-1/2 opacity-20"
              />
            )}

            {p.is_featured && (
              <span className="absolute left-3 top-3 rounded-capsule bg-deep px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-mint-50">
                Featured
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col p-6">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-mint-600">
              {p.category?.name ??
                THERAPEUTIC_AREAS.find((a) => a.id === p.therapeutic_area)?.name ??
                p.collections?.[0]?.name ??
                "Portfolio"}
            </p>

            <Heading className="mt-3 font-display text-[1.2rem] font-semibold leading-snug tracking-tight text-deep">
              {p.name}
            </Heading>

            {(p.generic_name || p.strength) && (
              <p className="mt-1.5 text-[0.85rem] text-ink-faint">
                {[p.generic_name, p.strength].filter(Boolean).join(" · ")}
              </p>
            )}

            {p.description && (
              <p className="mt-3 line-clamp-3 text-[0.88rem] leading-relaxed text-ink-soft">
                {p.description}
              </p>
            )}

            <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[color:var(--color-hairline)] pt-5 text-[0.78rem]">
              {p.form && (
                <div>
                  <dt className="text-ink-faint">Form</dt>
                  <dd className="mt-0.5 text-deep">{p.form}</dd>
                </div>
              )}
              {p.pack_size && (
                <div>
                  <dt className="text-ink-faint">Pack</dt>
                  <dd className="mt-0.5 text-deep">{p.pack_size}</dd>
                </div>
              )}
            </dl>

            <span className="mt-5 inline-flex items-center gap-1.5 text-[0.84rem] font-medium text-deep transition-colors duration-300 group-hover:text-mint-600">
              View product details
              <ArrowUpRight
                className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </Link>
      ))}
    </Reveal>
  );
}
