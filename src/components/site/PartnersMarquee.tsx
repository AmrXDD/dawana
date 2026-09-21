import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Marquee from "@/components/motion/Marquee";
import Reveal from "@/components/motion/Reveal";
import PartnerLogo from "@/components/site/PartnerLogo";
import { PARTNER_LOGOS } from "@/lib/partners";

/**
 * Two counter-running rows of partner logos, the last thing before the
 * footer. It sits on solid night (#04221f): the CTA band above ends on it and
 * the footer below starts on it, so the three read as one dark close with no
 * seams. The white tiles glow slightly against it and brighten on hover.
 */
export default function PartnersMarquee() {
  const half = Math.ceil(PARTNER_LOGOS.length / 2);
  const rows = [PARTNER_LOGOS.slice(0, half), PARTNER_LOGOS.slice(half)];

  return (
    <section
      aria-label="Our partners"
      className="relative isolate overflow-hidden bg-night pb-32 pt-4 md:pb-40"
    >
      {/* A faint mint wash behind the rows so the band has depth */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-72 w-[70rem] max-w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/10 blur-3xl"
      />

      <div className="u-shell">
        <Reveal className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-t border-[color:var(--color-night-line)] pt-14 md:pt-16">
          <div className="max-w-xl">
            <p className="u-eyebrow text-mint-400">
              Our partners
              <span className="ml-3 font-mono tabular-nums text-mint-300/50">
                {String(PARTNER_LOGOS.length).padStart(2, "0")}
              </span>
            </p>
            <h2 className="mt-4 font-display text-head font-semibold text-mint-50">
              The manufacturers we bring to Kuwait.
            </h2>
          </div>

          <Link
            href="/partners"
            className="group inline-flex items-center gap-2 rounded-capsule border border-white/15 px-5 py-2.5 text-[0.85rem] font-medium text-mint-100 transition-colors duration-300 hover:border-mint hover:bg-mint hover:text-mint-950"
          >
            All partners
            <ArrowUpRight
              className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Reveal>
      </div>

      <Reveal delay={0.12} className="mt-12 flex flex-col gap-3 md:mt-14 md:gap-4">
        {rows.map((row, r) => (
          <Marquee key={r} speed={r === 0 ? 60 : 68} reverse={r === 1}>
            {row.map((p) => (
              <PartnerLogo
                key={p.name}
                partner={p}
                className="mx-1.5 h-20 w-40 shrink-0 border-white/10 opacity-90 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.7)] transition-[opacity,transform] duration-500 hover:-translate-y-0.5 hover:opacity-100 md:mx-2 md:h-24 md:w-48"
                sizes="(min-width: 768px) 150px, 125px"
              />
            ))}
          </Marquee>
        ))}
      </Reveal>
    </section>
  );
}
