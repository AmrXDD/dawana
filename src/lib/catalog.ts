import { cache } from "react";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { NO_CATALOG, type CatalogPresence } from "@/lib/catalog-presence";
import { attachCategories, attachCollections } from "@/lib/product-collections";
import { getAreas, toPublicArea } from "@/lib/areas";
import type { Category, Collection, Product } from "@/lib/types";

/**
 * Is there anything published to show publicly?
 *
 * Uses the cookie-less anon client, so every public page stays statically
 * renderable. RLS already limits anon reads to published rows, and head-only
 * counts keep it cheap. Wrapped in React cache() so the layout, CTA band and
 * pages share one lookup per render. Any failure reads as "nothing to show" —
 * the safe direction, since it hides links rather than pointing at an empty
 * page.
 */
export const getCatalogPresence = cache(async (): Promise<CatalogPresence> => {
  const areas = (await getAreas()).map(toPublicArea);
  if (!isSupabaseConfigured()) return { ...NO_CATALOG, areas };

  try {
    const supabase = createPublicClient();
    const [products, collections, live] = await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }).eq("is_published", true),
      supabase.from("collections").select("id", { count: "exact", head: true }).eq("is_published", true),
      getLiveCategories(),
    ]);
    const hasProducts = !products.error && (products.count ?? 0) > 0;

    return {
      hasProducts,
      hasCollections: !collections.error && (collections.count ?? 0) > 0,
      categories: hasProducts ? live.categories.map(({ slug, name }) => ({ slug, name })) : [],
      hasUncategorized: hasProducts && live.hasUncategorized,
      areas,
    };
  } catch {
    return { ...NO_CATALOG, areas };
  }
});

/**
 * Categories that hold at least one published product, in admin order, and
 * whether any published product has no category. Decided from the products
 * themselves: after migration 0005 every category is publicly readable, so
 * "live" can't be left to RLS. Before migration 0004 there's no category_id,
 * the lookup errors and everything reads as uncategorised.
 */
const getLiveCategories = cache(async (): Promise<{ categories: Category[]; hasUncategorized: boolean }> => {
  const supabase = createPublicClient();
  const { data: published, error } = await supabase
    .from("products")
    .select("category_id")
    .eq("is_published", true);
  if (error) return { categories: [], hasUncategorized: true };

  const ids = new Set((published ?? []).map((p) => p.category_id as string | null).filter(Boolean) as string[]);
  const hasUncategorized = (published ?? []).some((p) => !p.category_id);
  if (ids.size === 0) return { categories: [], hasUncategorized };

  const { data } = await supabase
    .from("categories")
    .select("*")
    .in("id", [...ids])
    .order("position", { ascending: true });
  return { categories: (data ?? []) as Category[], hasUncategorized };
});

/**
 * Public catalogue reads. They filter on `is_published` explicitly as well as
 * relying on RLS, and degrade to an empty, non-throwing result when Supabase
 * isn't configured, which keeps the marketing site renderable before the
 * backend exists.
 */

export interface CatalogResult {
  products: Product[];
  collections: Collection[];
  /** The collection being filtered by, when it exists and is published. */
  activeCollection: Collection | null;
  /** Categories with at least one published product, in admin order. */
  categories: Category[];
  /** The category being filtered by, when it exists and has published products. */
  activeCategory: Category | null;
  configured: boolean;
}

const EMPTY_CATALOG = {
  products: [],
  collections: [],
  activeCollection: null,
  categories: [],
  activeCategory: null,
};

export async function getCatalog(filter: {
  area?: string;
  collection?: string;
  category?: string;
} = {}): Promise<CatalogResult> {
  if (!isSupabaseConfigured()) return { ...EMPTY_CATALOG, configured: false };

  try {
    const supabase = createPublicClient();

    const [{ data: collectionRows }, live] = await Promise.all([
      supabase
        .from("collections")
        .select("*")
        .eq("is_published", true)
        .order("position", { ascending: true }),
      getLiveCategories(),
    ]);
    const collections = (collectionRows ?? []) as Collection[];
    const activeCollection = filter.collection
      ? (collections.find((c) => c.slug === filter.collection) ?? null)
      : null;
    const categories = live.categories;
    // Old ?area= links name a therapeutic area, which is now a category.
    const wanted = filter.category ?? filter.area;
    const activeCategory = wanted ? (categories.find((c) => c.slug === wanted) ?? null) : null;

    // An unknown category, or one with nothing published, shows nothing.
    if (wanted && !activeCategory && !(filter.area && categories.length === 0)) {
      return { ...EMPTY_CATALOG, collections, categories, configured: true };
    }

    let productQuery = supabase
      .from("products")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("name", { ascending: true });

    // Before categories exist, ?area= still filters on the old column.
    if (filter.area && !activeCategory) productQuery = productQuery.eq("therapeutic_area", filter.area);
    if (activeCategory) productQuery = productQuery.eq("category_id", activeCategory.id);

    if (filter.collection) {
      // An unknown or unpublished collection shows nothing rather than everything.
      const { data: links } = activeCollection
        ? await supabase
            .from("product_collections")
            .select("product_id")
            .eq("collection_id", activeCollection.id)
        : { data: [] };
      const ids = (links ?? []).map((l) => l.product_id as string);
      if (ids.length === 0) {
        return { ...EMPTY_CATALOG, collections, activeCollection, categories, configured: true };
      }
      productQuery = productQuery.in("id", ids);
    }

    const { data } = await productQuery;
    const products = await attachCategories(
      supabase,
      await attachCollections(supabase, (data ?? []) as Product[]),
    );

    return { products, collections, activeCollection, categories, activeCategory, configured: true };
  } catch {
    return { ...EMPTY_CATALOG, configured: true };
  }
}

/** One published product by its page address, with a few from the same area. */
export async function getProduct(slug: string) {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    if (!data) return null;

    const [product] = await attachCategories(
      supabase,
      await attachCollections(supabase, [data as Product]),
    );

    // Siblings from the same therapeutic area (its category).
    let related: Product[] = [];
    const [column, value] = product.category_id
      ? ["category_id", product.category_id]
      : ["therapeutic_area", product.therapeutic_area];
    if (value) {
      const { data: rows } = await supabase
        .from("products")
        .select("*")
        .eq("is_published", true)
        .eq(column, value)
        .neq("id", product.id)
        .order("is_featured", { ascending: false })
        .order("name", { ascending: true })
        .limit(3);
      related = (rows ?? []) as Product[];
    }

    return { product, related };
  } catch {
    return null;
  }
}

/** Published product addresses, for the sitemap. */
export async function getPublishedProductSlugs() {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data } = await createPublicClient()
      .from("products")
      .select("slug, updated_at")
      .eq("is_published", true);
    return (data ?? []) as { slug: string; updated_at: string }[];
  } catch {
    return [];
  }
}

export async function getPartners() {
  if (!isSupabaseConfigured()) return { partners: [], configured: false };

  try {
    const { data } = await createPublicClient()
      .from("partners")
      .select("*")
      .eq("is_published", true)
      .order("position", { ascending: true });

    return { partners: data ?? [], configured: true };
  } catch {
    return { partners: [], configured: true };
  }
}
