import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Marquee from "@/components/motion/Marquee";
import Reveal from "@/components/motion/Reveal";
import SplitText from "@/components/motion/SplitText";
import PartnerLogo from "@/components/site/PartnerLogo";
import { PARTNER_LOGOS } from "@/lib/partners";

/**
 * Two counter-running rows of partner logos, directly before the Kuwait
 * skyline. Transparent background so the section keeps the bone page that
 * SkylineReveal grades in from; a soft mint wash behind the rows gives the
 * white tiles something to sit on.
 */
export default function PartnersMarquee() {
  const half = Math.ceil(PARTNER_LOGOS.length / 2);
  const rows = [PARTNER_LOGOS.slice(0, half), PARTNER_LOGOS.slice(half)];

  return (
    <section aria-label="Our partners" className="relative isolate overflow-hidden u-band">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[62%] -z-10 h-64 w-[72rem] max-w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/12 blur-3xl"
      />

      <div className="u-shell">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="max-w-2xl">
            <p className="u-eyebrow flex items-center gap-3 text-mint-600">
              Our partners
              <span className="font-mono tabular-nums text-ink-faint">
                {String(PARTNER_LOGOS.length).padStart(2, "0")}
              </span>
            </p>
            <SplitText
              as="h2"
              mode="words"
              className="mt-5 font-display text-title font-semibold text-deep"
            >
              The manufacturers we bring to Kuwait.
            </SplitText>
          </div>

          <Reveal delay={0.1}>
            <Link
              href="/partners"
              className="group inline-flex items-center gap-2 rounded-capsule border border-[color:var(--color-hairline)] bg-paper-pure/60 px-5 py-2.5 text-[0.85rem] font-medium text-deep backdrop-blur-[2px] transition-colors duration-300 hover:border-deep hover:bg-deep hover:text-mint-50"
            >
              All partners
              <ArrowUpRight
                className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Reveal>
        </div>
      </div>

      <Reveal delay={0.12} className="mt-14 flex flex-col gap-3 md:mt-16 md:gap-4">
        {rows.map((row, r) => (
          <Marquee key={r} speed={r === 0 ? 58 : 66} reverse={r === 1}>
            {row.map((p) => (
              <PartnerLogo
                key={p.slug}
                partner={p}
                className="mx-1.5 h-20 w-40 shrink-0 shadow-[0_16px_36px_-26px_rgba(3,90,81,0.5)] transition-[border-color,transform] duration-500 hover:-translate-y-0.5 hover:border-mint-400 md:mx-2 md:h-24 md:w-48"
                sizes="(min-width: 768px) 150px, 125px"
              />
            ))}
          </Marquee>
        ))}
      </Reveal>
    </section>
  );
}
