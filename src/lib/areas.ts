import "server-only";
import { cache } from "react";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { THERAPEUTIC_AREAS } from "@/lib/brand";
import { DEFAULT_AREA_PARTNERS, partnersFor, type PartnerLogo } from "@/lib/partners";
import type { PublicArea } from "@/lib/catalog-presence";

/**
 * Therapeutic areas for the public site.
 *
 * They live in the admin as categories (migration 0005 seeds the six from the
 * company profile), each with the suppliers that support it. An area is shown
 * while it has a published product or at least one supplier; one with
 * neither stays in the admin but has no trace on the site.
 *
 * Until the database has them (not configured, or 0005 not yet run) this
 * falls back to the company profile's six areas and their default suppliers,
 * so the site never loses its therapeutics section.
 */
export interface Area extends PublicArea {
  /** The category's id, or null for the built-in fallback. */
  id: string | null;
  partners: PartnerLogo[];
  /** Published products in this area. */
  productCount: number;
}

interface Row {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  partner_slugs: string[] | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

function number(areas: Omit<Area, "index">[]): Area[] {
  return areas.map((a, i) => ({ ...a, index: pad(i + 1) }));
}

function fallback(): Area[] {
  return number(
    THERAPEUTIC_AREAS.map((a) => ({
      id: null,
      slug: a.id,
      name: a.name,
      blurb: a.blurb,
      partners: partnersFor(DEFAULT_AREA_PARTNERS[a.id]),
      productCount: 0,
    })).filter((a) => a.partners.length > 0),
  );
}

/** The areas visitors can see, in admin order. One lookup per render. */
export const getAreas = cache(async (): Promise<Area[]> => {
  if (!isSupabaseConfigured()) return fallback();

  try {
    const db = createPublicClient();
    const [categories, products] = await Promise.all([
      db
        .from("categories")
        .select("id, slug, name, description, partner_slugs")
        .order("position", { ascending: true }),
      db.from("products").select("category_id").eq("is_published", true).not("category_id", "is", null),
    ]);
    // No partner_slugs column yet means 0005 hasn't run.
    if (categories.error) return fallback();

    const counts = new Map<string, number>();
    for (const p of products.data ?? []) {
      counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
    }

    // Short blurbs for the six built-in areas when the admin left it empty.
    const builtIn = new Map<string, string>(THERAPEUTIC_AREAS.map((a) => [a.id, a.blurb]));

    return number(
      ((categories.data ?? []) as Row[])
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          blurb: c.description?.trim() || builtIn.get(c.slug) || "",
          partners: partnersFor(c.partner_slugs),
          productCount: counts.get(c.id) ?? 0,
        }))
        .filter((a) => a.productCount > 0 || a.partners.length > 0),
    );
  } catch {
    return fallback();
  }
});

export async function getArea(slug: string) {
  const areas = await getAreas();
  const index = areas.findIndex((a) => a.slug === slug);
  if (index === -1) return null;
  return {
    area: areas[index],
    areas,
    previous: areas[index - 1] ?? null,
    next: areas[index + 1] ?? null,
  };
}

/** Just what client components need. */
export const toPublicArea = ({ slug, name, blurb, index }: Area): PublicArea => ({
  slug,
  name,
  blurb,
  index,
});
