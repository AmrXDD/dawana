import { NAV_LINKS, THERAPEUTIC_AREAS } from "@/lib/brand";
import { DEFAULT_AREA_PARTNERS } from "@/lib/partners";

/**
 * Whether the public catalogue has anything to show.
 *
 * Products and collections are managed in the admin, but until at least one
 * is *published* the public site shows no trace of them: no nav links, no
 * "View products" buttons, no /products page. Publishing the first one brings
 * all of it back exactly as designed.
 *
 * Therapeutic areas (the admin's categories) follow the same idea: an area is
 * on the site — in the nav, the footer, the home page rail, the therapeutics
 * page and at its own /therapeutics/<slug> page — while it has something to
 * show: a published product, or suppliers assigned to it in the admin.
 *
 * Pure and import-safe on both server and client.
 */
export interface CatalogCategory {
  slug: string;
  name: string;
}

/** A therapeutic area as the public site shows it. */
export interface PublicArea {
  slug: string;
  name: string;
  blurb: string;
  /** "01", "02"… in display order among the areas that are shown. */
  index: string;
}

export interface CatalogPresence {
  hasProducts: boolean;
  hasCollections: boolean;
  /** Categories with at least one published product, in admin order. */
  categories: CatalogCategory[];
  /** Published products that aren't in any category yet. */
  hasUncategorized: boolean;
  /** Therapeutic areas with a published product or a supplier, in admin order. */
  areas: PublicArea[];
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The areas from the company profile — what shows before the admin has any say. */
export const STATIC_AREAS: PublicArea[] = THERAPEUTIC_AREAS.filter(
  (a) => (DEFAULT_AREA_PARTNERS[a.id]?.length ?? 0) > 0,
).map((a, i) => ({ slug: a.id, name: a.name, blurb: a.blurb, index: pad(i + 1) }));

export const NO_CATALOG: CatalogPresence = {
  hasProducts: false,
  hasCollections: false,
  categories: [],
  hasUncategorized: false,
  areas: STATIC_AREAS,
};

/** The /products page exists if it has either products or collections to list. */
export function hasCatalog(presence: CatalogPresence) {
  return presence.hasProducts || presence.hasCollections;
}

/** Every link to a therapeutic area goes to its own page. */
export const areaHref = (slug: string) => `/therapeutics/${encodeURIComponent(slug)}`;

/** A category is a therapeutic area, so it links to the same page. */
export const categoryHref = areaHref;

/** "01" style index for a count, e.g. "06 areas". */
export const countLabel = (n: number) => pad(n);

/** Primary navigation, minus the catalogue while there's nothing published. */
export function navLinksFor(presence: CatalogPresence) {
  return NAV_LINKS.filter((link) => link.href !== "/products" || hasCatalog(presence)).map(
    ({ href, label }) => ({ href, label }),
  );
}
