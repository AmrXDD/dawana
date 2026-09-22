import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import PageHero from "@/components/site/PageHero";
import CTABand from "@/components/site/CTABand";
import PartnerLogo from "@/components/site/PartnerLogo";
import ProductGrid from "@/components/site/ProductGrid";
import Reveal from "@/components/motion/Reveal";
import SplitText from "@/components/motion/SplitText";
import { getArea } from "@/lib/areas";
import { getCatalog } from "@/lib/catalog";
import { areaHref, countLabel } from "@/lib/catalog-presence";
import { BRAND } from "@/lib/brand";

/* Rendered on first visit and cached; admin saves refresh it. */
export const revalidate = 300;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getArea((await params).slug);
  if (!found) return { title: "Therapeutics" };
  return {
    title: found.area.name,
    description:
      found.area.blurb ||
      `${found.area.name} — the partners and products ${BRAND.name} brings to Kuwait.`,
  };
}

/**
 * One therapeutic area: what it covers, the suppliers behind it and its
 * published products. The page exists while the area has either; each
 * section appears only when it has something in it.
 */
export default async function TherapeuticAreaPage({ params }: Props) {
  const found = await getArea((await params).slug);
  if (!found) notFound();

  const { area, areas, previous, next } = found;
  const { products } = area.productCount > 0 ? await getCatalog({ category: area.slug }) : { products: [] };

  return (
    <>
      <PageHero
        eyebrow={`Therapeutic area · ${area.index} / ${countLabel(areas.length)}`}
        title={area.name}
        lede={area.blurb || undefined}
        back={{ href: "/therapeutics", label: "All therapeutic areas" }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ink-faint">
            {[
              area.partners.length > 0 &&
                `${area.partners.length} ${area.partners.length === 1 ? "supplier" : "suppliers"}`,
              area.productCount > 0 &&
                `${area.productCount} ${area.productCount === 1 ? "product" : "products"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </PageHero>

      {/* Suppliers who support this area */}
      {area.partners.length > 0 && (
        <section aria-label={`${area.name} suppliers`} className="relative pb-20 md:pb-24">
          <div className="u-shell">
            <div className="border-t border-[color:var(--color-hairline)] pt-10">
              <p className="u-eyebrow text-mint-600">Our suppliers</p>
              <SplitText
                as="h2"
                mode="words"
                className="mt-4 max-w-2xl font-display text-head font-semibold text-deep"
              >
                {`The partners behind ${area.name}.`}
              </SplitText>
            </div>

            <Reveal
              stagger
              each={0.05}
              className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
            >
              {area.partners.map((p) => (
                <figure key={p.slug} className="flex flex-col gap-3">
                  <PartnerLogo
                    partner={p}
                    className="aspect-[3/2] shadow-[0_18px_40px_-30px_rgba(3,90,81,0.45)] transition-colors duration-500 hover:border-mint-400"
                    sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
                  />
                  <figcaption className="px-1 text-[0.82rem] text-ink-soft">{p.name}</figcaption>
                </figure>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* Published products in this area */}
      {products.length > 0 && (
        <section aria-labelledby="products" className="relative pb-20 md:pb-24">
          <div className="u-shell">
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[color:var(--color-hairline)] pt-10">
              <div>
                <p className="u-eyebrow text-mint-600">Portfolio</p>
                <h2 id="products" className="mt-4 font-display text-head font-semibold text-deep">
                  {area.name} products
                </h2>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-deep transition-colors hover:text-mint-600"
              >
                The full portfolio
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <ProductGrid products={products} className="mt-8" headingLevel="h3" />
          </div>
        </section>
      )}

      {/* Next / previous area */}
      {(previous || next) && (
        <nav aria-label="Other therapeutic areas" className="relative pb-24">
          <div className="u-shell grid gap-3 border-t border-[color:var(--color-hairline)] pt-10 sm:grid-cols-2">
            {previous ? (
              <Link
                href={areaHref(previous.slug)}
                className="group flex flex-col rounded-card border border-[color:var(--color-hairline)] bg-paper-pure/60 p-6 backdrop-blur-[2px] transition-colors duration-500 hover:border-mint-400"
              >
                <span className="u-eyebrow flex items-center gap-2 text-ink-faint">
                  <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" aria-hidden="true" />
                  Previous · {previous.index}
                </span>
                <span className="mt-3 font-display text-[1.3rem] font-semibold tracking-tight text-deep">
                  {previous.name}
                </span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next && (
              <Link
                href={areaHref(next.slug)}
                className="group flex flex-col items-end rounded-card border border-[color:var(--color-hairline)] bg-paper-pure/60 p-6 text-right backdrop-blur-[2px] transition-colors duration-500 hover:border-mint-400"
              >
                <span className="u-eyebrow flex items-center gap-2 text-ink-faint">
                  Next · {next.index}
                  <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
                <span className="mt-3 font-display text-[1.3rem] font-semibold tracking-tight text-deep">
                  {next.name}
                </span>
              </Link>
            )}
          </div>
        </nav>
      )}

      <CTABand />
    </>
  );
}
