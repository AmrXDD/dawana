/**
 * Manufacturing partners, as shown on the "Our Partners" slide of the
 * company profile. Logos were lifted from that slide into /public/partners
 * with their transparency intact.
 */

export interface PartnerLogo {
  /** Stable id, also the logo's file name. Stored against categories in the admin. */
  slug: string;
  name: string;
  logo: string;
}

const logo = (slug: string, name: string): PartnerLogo => ({
  slug,
  name,
  logo: `/partners/${slug}.png`,
});

export const PARTNER_LOGOS: readonly PartnerLogo[] = [
  logo("bebina", "Bebina"),
  logo("bluem", "bluem"),
  logo("biomed", "Biomed Pharma"),
  logo("brudylab", "Brudylab"),
  logo("camoleon", "Camoleon"),
  logo("coswell", "Coswell"),
  logo("crevil", "Crevil Germany"),
  logo("gp", "GP"),
  logo("hager-werken", "Hager & Werken"),
  logo("ibn-al-haytham", "Ibn Al Haytham Pharma"),
  logo("hydra-egypt", "Hydra Egypt"),
  logo("mediunion", "Mediunion"),
  logo("medico-labs", "Medico Labs"),
  logo("miradent", "Miradent"),
  logo("novatec", "Novatec Healthcare"),
  logo("swiss-energy", "Swiss Energy"),
  logo("ultra-medica", "Ultra Medica"),
  logo("west-coast", "West-Coast Pharmaceutical Works"),
  logo("wug", "WUG"),
  logo("zahr", "Zahr"),
];

const BY_SLUG = new Map(PARTNER_LOGOS.map((p) => [p.slug, p]));

/** Partners for the given slugs, in the given order, skipping unknown ones. */
export function partnersFor(slugs: readonly string[] | null | undefined): PartnerLogo[] {
  return (slugs ?? []).map((s) => BY_SLUG.get(s)).filter((p): p is PartnerLogo => Boolean(p));
}

export const isPartnerSlug = (slug: string) => BY_SLUG.has(slug);

/**
 * Which suppliers support each therapeutic area, as listed by Dawana. This is
 * the starting point only: migration 0005 seeds it into the categories table
 * and from then on it's edited under Admin → Categories. The site falls back
 * to it only while that migration hasn't been run.
 */
export const DEFAULT_AREA_PARTNERS: Record<string, readonly string[]> = {
  "mom-and-baby": ["bebina", "gp", "ibn-al-haytham", "novatec"],
  diabetes: ["brudylab", "medico-labs", "ultra-medica", "west-coast"],
  neurology: ["biomed", "ibn-al-haytham", "ultra-medica"],
  nutraceuticals: ["ibn-al-haytham", "swiss-energy", "west-coast", "wug"],
  ophthalmology: ["ibn-al-haytham", "medico-labs", "ultra-medica"],
  "oral-care": ["bluem", "hager-werken", "miradent"],
};
