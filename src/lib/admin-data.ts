import { createAdminClient, isAdminDataConfigured } from "@/lib/supabase/server";
import { attachCategories, attachCollections } from "@/lib/product-collections";
import type { Category, Collection, ContactMessage, EmailLogEntry, Product } from "@/lib/types";

/**
 * Read helpers for the admin screens.
 *
 * Every function degrades to an empty result (plus a `configured` flag) when
 * Supabase env vars are absent, so the dashboard is explorable before the
 * project is wired up rather than throwing a 500.
 */

export interface Listing<T> {
  rows: T[];
  count: number;
  configured: boolean;
  error: string | null;
}

const empty = <T,>(configured: boolean, error: string | null = null): Listing<T> => ({
  rows: [],
  count: 0,
  configured,
  error,
});

export async function getProducts(opts?: {
  search?: string;
  area?: string;
  limit?: number;
}): Promise<Listing<Product>> {
  if (!isAdminDataConfigured()) return empty<Product>(false);

  try {
    const supabase = createAdminClient();
    let query = supabase
      .from("products")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(opts?.limit ?? 100);

    if (opts?.search) {
      const q = `%${opts.search}%`;
      query = query.or(
        `name.ilike.${q},sku.ilike.${q},generic_name.ilike.${q},manufacturer.ilike.${q}`,
      );
    }
    if (opts?.area) query = query.eq("therapeutic_area", opts.area);

    const { data, error, count } = await query;
    if (error) return empty<Product>(true, error.message);

    return {
      rows: await attachCategories(
        supabase,
        await attachCollections(supabase, (data ?? []) as Product[]),
      ),
      count: count ?? 0,
      configured: true,
      error: null,
    };
  } catch (e) {
    return empty<Product>(true, e instanceof Error ? e.message : "Unknown error");
  }
}

export async function getCollections(): Promise<Listing<Collection>> {
  if (!isAdminDataConfigured()) return empty<Collection>(false);

  try {
    const supabase = createAdminClient();
    const { data, error, count } = await supabase
      .from("collections")
      .select("*", { count: "exact" })
      .order("position", { ascending: true });

    if (error) return empty<Collection>(true, error.message);

    // How many products sit in each collection, for the admin cards.
    const { data: links } = await supabase.from("product_collections").select("collection_id");
    const counts = new Map<string, number>();
    for (const l of links ?? []) counts.set(l.collection_id, (counts.get(l.collection_id) ?? 0) + 1);

    return {
      rows: ((data ?? []) as Collection[]).map((c) => ({ ...c, product_count: counts.get(c.id) ?? 0 })),
      count: count ?? 0,
      configured: true,
      error: null,
    };
  } catch (e) {
    return empty<Collection>(true, e instanceof Error ? e.message : "Unknown error");
  }
}

/**
 * Categories with how many products each holds and how many are live.
 * `available` is false until migration 0004 has run, `suppliersAvailable`
 * until 0005 has (it adds each category's suppliers).
 */
type CategoryListing = Listing<Category> & { available: boolean; suppliersAvailable: boolean };

export async function getCategories(): Promise<CategoryListing> {
  if (!isAdminDataConfigured()) {
    return { ...empty<Category>(false), available: false, suppliersAvailable: false };
  }

  try {
    const supabase = createAdminClient();
    const { data, error, count } = await supabase
      .from("categories")
      .select("*", { count: "exact" })
      .order("position", { ascending: true });

    if (error) return { ...empty<Category>(true), available: false, suppliersAvailable: false };

    const [{ data: products }, suppliers] = await Promise.all([
      supabase.from("products").select("category_id, is_published").not("category_id", "is", null),
      supabase.from("categories").select("partner_slugs").limit(1),
    ]);
    const total = new Map<string, number>();
    const live = new Map<string, number>();
    for (const p of products ?? []) {
      total.set(p.category_id, (total.get(p.category_id) ?? 0) + 1);
      if (p.is_published) live.set(p.category_id, (live.get(p.category_id) ?? 0) + 1);
    }

    return {
      rows: ((data ?? []) as Category[]).map((c) => ({
        ...c,
        product_count: total.get(c.id) ?? 0,
        published_count: live.get(c.id) ?? 0,
      })),
      count: count ?? 0,
      configured: true,
      error: null,
      available: true,
      suppliersAvailable: !suppliers.error,
    };
  } catch (e) {
    return {
      ...empty<Category>(true, e instanceof Error ? e.message : "Unknown error"),
      available: false,
      suppliersAvailable: false,
    };
  }
}

export async function getMessages(limit = 20): Promise<Listing<ContactMessage>> {
  if (!isAdminDataConfigured()) return empty<ContactMessage>(false);

  try {
    const supabase = createAdminClient();
    const { data, error, count } = await supabase
      .from("contact_messages")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) return empty<ContactMessage>(true, error.message);
    return {
      rows: (data ?? []) as ContactMessage[],
      count: count ?? 0,
      configured: true,
      error: null,
    };
  } catch (e) {
    return empty<ContactMessage>(true, e instanceof Error ? e.message : "Unknown error");
  }
}

export interface DocSummary {
  kind: "receipts" | "contracts" | "proposals";
  total: number;
  draft: number;
  recent: { id: string; ref: string; title: string; status: string; created_at: string }[];
}

export async function getDocSummary(
  kind: DocSummary["kind"],
): Promise<DocSummary & { configured: boolean }> {
  const base = { kind, total: 0, draft: 0, recent: [], configured: false };
  if (!isAdminDataConfigured()) return base;

  try {
    const supabase = createAdminClient();
    const titleCol = kind === "receipts" ? "ref" : "title";

    const [{ count: total }, { count: draft }, { data }] = await Promise.all([
      supabase.from(kind).select("id", { count: "exact", head: true }),
      supabase
        .from(kind)
        .select("id", { count: "exact", head: true })
        .eq("status", "draft"),
      supabase
        .from(kind)
        .select(`id, ref, status, created_at, ${titleCol}`)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    return {
      kind,
      total: total ?? 0,
      draft: draft ?? 0,
      recent: ((data ?? []) as Record<string, string>[]).map((r) => ({
        id: r.id,
        ref: r.ref,
        title: r[titleCol] ?? r.ref,
        status: r.status,
        created_at: r.created_at,
      })),
      configured: true,
    };
  } catch {
    return { ...base, configured: true };
  }
}

/**
 * Recent rows from email_log. `available` is false until migration 0003 has
 * run, so screens can say so instead of showing an empty history.
 */
export async function getEmailActivity(opts?: {
  relatedType?: string;
  relatedIds?: string[];
  limit?: number;
}): Promise<{ rows: EmailLogEntry[]; available: boolean }> {
  if (!isAdminDataConfigured()) return { rows: [], available: false };

  try {
    let query = createAdminClient()
      .from("email_log")
      .select(
        "id, kind, to_email, subject, status, error, related_type, related_id, body, created_at, author:admin_accounts(username, full_name)",
      )
      .order("created_at", { ascending: false })
      .limit(opts?.limit ?? 50);

    if (opts?.relatedType) query = query.eq("related_type", opts.relatedType);
    if (opts?.relatedIds) {
      if (opts.relatedIds.length === 0) return { rows: [], available: true };
      query = query.in("related_id", opts.relatedIds);
    }

    const { data, error } = await query;
    if (error) return { rows: [], available: false };
    return { rows: (data ?? []) as unknown as EmailLogEntry[], available: true };
  } catch {
    return { rows: [], available: false };
  }
}
