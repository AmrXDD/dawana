import { NAV_LINKS } from "@/lib/brand";

/**
 * Whether the public catalogue has anything to show.
 *
 * Products and collections are managed in the admin, but until at least one
 * is *published* the public site shows no trace of them: no nav links, no
 * "View products" buttons, no /products page. Publishing the first one brings
 * all of it back exactly as designed.
 *
 * Categories follow the same rule one level down: a category appears (in the
 * nav, the footer and as a tab on /products) only while it has a published
 * product in it, and disappears again when its last one is unpublished.
 *
 * Pure and import-safe on both server and client.
 */
export interface CatalogCategory {
  slug: string;
  name: string;
}

export interface CatalogPresence {
  hasProducts: boolean;
  hasCollections: boolean;
  /** Categories with at least one published product, in admin order. */
  categories: CatalogCategory[];
  /** Published products that aren't in any category yet. */
  hasUncategorized: boolean;
}

export const NO_CATALOG: CatalogPresence = {
  hasProducts: false,
  hasCollections: false,
  categories: [],
  hasUncategorized: false,
};

/** The /products page exists if it has either products or collections to list. */
export function hasCatalog(presence: CatalogPresence) {
  return presence.hasProducts || presence.hasCollections;
}

export const categoryHref = (slug: string) => `/products?category=${encodeURIComponent(slug)}`;

/**
 * The catalogue's entries in site navigation. "Products" splits into one link
 * per live category; a plain "Products" link remains only when there's
 * nothing categorised to split it into, and "All products" joins the
 * categories when some published products have no category (so they're
 * still reachable).
 */
export function catalogLinks(presence: CatalogPresence): { href: string; label: string }[] {
  if (!hasCatalog(presence)) return [];
  if (presence.categories.length === 0) return [{ href: "/products", label: "Products" }];

  return [
    ...presence.categories.map((c) => ({ href: categoryHref(c.slug), label: c.name })),
    ...(presence.hasUncategorized ? [{ href: "/products", label: "All products" }] : []),
  ];
}

/** Primary navigation with the catalogue entry expanded into its live categories. */
export function navLinksFor(presence: CatalogPresence) {
  return NAV_LINKS.flatMap((link) =>
    link.href === "/products" ? catalogLinks(presence) : [{ href: link.href, label: link.label }],
  );
}
