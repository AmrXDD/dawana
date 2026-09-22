import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import PageHero from "@/components/site/PageHero";
import Channels from "@/components/site/Channels";
import CTABand from "@/components/site/CTABand";
import Reveal from "@/components/motion/Reveal";
import PulseLine from "@/components/motion/PulseLine";
import { getAreas } from "@/lib/areas";
import { areaHref } from "@/lib/catalog-presence";

export const metadata: Metadata = {
  title: "Therapeutics",
  description:
    "Six therapeutic areas — mom and baby care, diabetes, neurology, nutraceuticals, ophthalmology and oral care — served across Kuwait's public and private healthcare sectors.",
};

export default async function TherapeuticsPage() {
  // Areas with a published product or a supplier, in admin order.
  const areas = await getAreas();

  return (
    <>
      <PageHero
        eyebrow="Our services"
        title={`${areas.length === 6 ? "Six" : areas.length} therapeutic ${areas.length === 1 ? "area" : "areas"}, one standard of care.`}
        lede="Each portfolio is built around partners whose manufacturing and clinical evidence meet the expectations of Kuwait's regulators and clinicians alike."
      />

      {/* Editorial list — alternating rows rather than a card grid, so the
          page doesn't repeat the home page's scroller. */}
      <section className="relative pb-8">
        <div className="u-shell">
          <ul className="border-t border-[color:var(--color-hairline)]">
            {areas.map((area) => (
              <li
                key={area.slug}
                id={area.slug}
                className="scroll-mt-32 border-b border-[color:var(--color-hairline)]"
              >
                <Reveal>
                  <div className="grid gap-6 py-12 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-12 md:py-16">
                    <span className="font-mono text-[0.78rem] tracking-[0.2em] text-mint-500 md:pt-3">
                      {area.index}
                    </span>

                    <div className="max-w-3xl">
                      <h2 className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-tight tracking-tight text-deep">
                        <Link href={areaHref(area.slug)} className="transition-colors duration-300 hover:text-mint-600">
                          {area.name}
                        </Link>
                      </h2>
                      <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-ink-soft">
                        {area.blurb}
                      </p>

                      {area.partners.length > 0 && (
                        <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] text-ink-soft">
                          <span className="u-eyebrow mr-1 text-mint-600">Suppliers</span>
                          {area.partners.map((p, i) => (
                            <span key={p.slug}>
                              {p.name}
                              {i < area.partners.length - 1 && <span className="ml-2 text-mint-500">·</span>}
                            </span>
                          ))}
                        </p>
                      )}

                      <PulseLine
                        className="mt-8 h-10 w-full max-w-sm text-mint/35"
                        beats={2}
                        strokeWidth={1.5}
                        height={90}
                        width={420}
                        duration={1.8}
                      />
                    </div>

                    <Link
                      href={areaHref(area.slug)}
                        className="group inline-flex shrink-0 items-center gap-2 rounded-capsule border border-[color:var(--color-hairline)] px-5 py-3 text-[0.85rem] text-deep transition-colors duration-300 hover:border-mint-500 hover:bg-mint-50 md:mt-2"
                      >
                        Explore {area.name}
                        <ArrowUpRight
                          className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Channels />
      <CTABand />
    </>
  );
}
