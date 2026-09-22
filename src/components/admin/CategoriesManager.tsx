"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import Image from "next/image";
import { Check, ExternalLink, Eye, EyeOff, GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { Panel } from "@/components/admin/Shell";
import { TextAreaField, TextField } from "@/components/ui/Field";
import {
  deleteCategory,
  listCategories,
  reorderCategories,
  saveCategory,
} from "@/lib/actions/catalog";
import { areaHref } from "@/lib/catalog-presence";
import { PARTNER_LOGOS, partnersFor } from "@/lib/partners";
import { cn, slugify } from "@/lib/utils";
import type { Category } from "@/lib/types";

const BLANK = { name: "", slug: "", description: "", partner_slugs: [] as string[] };

/**
 * Categories are the therapeutic areas. There's no publish switch: an area
 * shows on the site — with its own page — by itself as soon as it has a
 * published product or a supplier assigned here, and hides again when it has
 * neither.
 */
export default function CategoriesManager({
  initialCategories,
  configured,
  available,
  suppliersAvailable,
}: {
  initialCategories: Category[];
  configured: boolean;
  /** False until migration 0004 has run. */
  available: boolean;
  /** False until migration 0005 has run. */
  suppliersAvailable: boolean;
}) {
  const [rows, setRows] = useState<Category[]>(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [draft, setDraft] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  // Keeps the product counts, which only the server knows, across a refresh.
  const refresh = useCallback(async () => {
    if (!configured) return;
    const result = await listCategories();
    if (!result.ok) return;
    setRows((prev) =>
      result.data.map((c) => {
        const known = prev.find((p) => p.id === c.id);
        return { ...c, product_count: known?.product_count ?? 0, published_count: known?.published_count ?? 0 };
      }),
    );
  }, [configured]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const usable = configured && available;

  function startCreate() {
    setEditing(null);
    setDraft(BLANK);
    setOpen(true);
  }

  function startEdit(c: Category) {
    setEditing(c);
    setDraft({
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      partner_slugs: c.partner_slugs ?? [],
    });
    setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!usable) {
      toast.error("Run the categories migration to save categories.");
      return;
    }

    setSaving(true);
    try {
      const result = await saveCategory(
        {
          name: draft.name,
          slug: draft.slug.trim() || slugify(draft.name),
          description: draft.description.trim() || null,
          ...(suppliersAvailable ? { partner_slugs: draft.partner_slugs } : {}),
        },
        editing?.id,
      );
      if (!result.ok) throw new Error(result.error);
      toast.success(editing ? "Category updated." : "Category created.");
      setOpen(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  /** Swaps with the neighbour, then persists the whole order. */
  async function move(c: Category, dir: -1 | 1) {
    const index = rows.findIndex((r) => r.id === c.id);
    const target = index + dir;
    if (target < 0 || target >= rows.length) return;

    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    const repositioned = next.map((r, i) => ({ ...r, position: i }));
    setRows(repositioned);

    if (!usable) return;
    const result = await reorderCategories(repositioned.map((r) => r.id));
    if (!result.ok) toast.error(result.error);
  }

  async function remove(c: Category) {
    if (!usable) return;
    const note = c.product_count
      ? ` Its ${c.product_count} ${c.product_count === 1 ? "product stays" : "products stay"}, without a category.`
      : "";
    if (!confirm(`Delete "${c.name}"?${note}`)) return;

    const snapshot = rows;
    setRows((prev) => prev.filter((r) => r.id !== c.id));
    const result = await deleteCategory(c.id);
    if (!result.ok) {
      setRows(snapshot);
      toast.error(result.error);
    } else {
      toast.success("Category deleted.");
    }
  }

  return (
    <>
      {configured && (!available || !suppliersAvailable) && (
        <div className="mb-5 rounded-card border border-signal-warn/30 bg-signal-warn/8 px-5 py-4 text-[0.85rem] leading-relaxed text-mint-100">
          {available ? "Suppliers per area need" : "Categories need"} a database update. Run{" "}
          {!available && (
            <>
              <code className="font-mono text-[0.8rem] text-mint">0004_product_categories.sql</code> then{" "}
            </>
          )}
          <code className="font-mono text-[0.8rem] text-mint">0005_therapeutic_areas.sql</code>{" "}
          (in supabase/migrations) in Supabase → SQL Editor, then reload this page. 0005 also
          adds the six therapeutic areas with their suppliers.
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[0.85rem] leading-relaxed text-mint-200/55">
          Each category is a therapeutic area with its own page on the site. It
          shows — in the menu, the footer, the home page and at its page — while
          it has a published product or at least one supplier, and hides when it
          has neither.
        </p>
        <Button variant="mint" onClick={startCreate} disabled={!usable}>
          <Plus className="size-4" aria-hidden="true" />
          New category
        </Button>
      </div>

      {rows.length === 0 ? (
        <Panel>
          <p className="py-14 text-center text-[0.9rem] text-mint-200/45">
            {!configured
              ? "Connect the database to manage categories."
              : available
                ? "No categories yet. Create one — e.g. Diabetes, Oral Care."
                : "Categories will appear here once the migration has run."}
          </p>
        </Panel>
      ) : (
        <Panel>
          <ul className="divide-y divide-[color:var(--color-night-line)]">
            {rows.map((c, i) => {
              const suppliers = partnersFor(c.partner_slugs);
              const live = (c.published_count ?? 0) > 0 || suppliers.length > 0;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-1 last:pb-1">
                  <span className="flex items-center gap-0.5">
                    <GripVertical className="size-4 text-mint-300/25" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => move(c, -1)}
                      disabled={i === 0}
                      aria-label={`Move ${c.name} up`}
                      className="grid size-7 place-items-center rounded-tight text-mint-300/50 transition-colors hover:bg-white/6 hover:text-mint disabled:opacity-25"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(c, 1)}
                      disabled={i === rows.length - 1}
                      aria-label={`Move ${c.name} down`}
                      className="grid size-7 place-items-center rounded-tight text-mint-300/50 transition-colors hover:bg-white/6 hover:text-mint disabled:opacity-25"
                    >
                      ↓
                    </button>
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2.5">
                      <span className="font-mono text-[0.7rem] tabular-nums text-mint-300/40">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate font-display text-[1.05rem] font-semibold text-mint-50">
                        {c.name}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-[0.7rem] text-mint-300/40">
                      /therapeutics/{c.slug}
                      <span className="text-mint-300/60">
                        {" · "}
                        {c.product_count ?? 0} {(c.product_count ?? 0) === 1 ? "product" : "products"}
                        {(c.product_count ?? 0) > 0 && `, ${c.published_count ?? 0} live`}
                      </span>
                    </p>
                    {c.description && (
                      <p className="mt-1.5 line-clamp-1 text-[0.82rem] text-mint-200/50">{c.description}</p>
                    )}
                    {suppliers.length > 0 && (
                      <p className="mt-2 flex flex-wrap gap-1.5">
                        {suppliers.map((p) => (
                          <span
                            key={p.slug}
                            className="rounded-capsule border border-[color:var(--color-night-line)] px-2 py-0.5 text-[0.7rem] text-mint-200/70"
                          >
                            {p.name}
                          </span>
                        ))}
                      </p>
                    )}
                  </div>

                  <span
                    title={
                      live
                        ? "Shown on the site: it has published products or suppliers."
                        : "Hidden on the site until it has a published product or a supplier."
                    }
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-capsule px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.14em]",
                      live ? "bg-signal-good/12 text-signal-good" : "bg-white/6 text-mint-300/60",
                    )}
                  >
                    {live ? <Eye className="size-3" aria-hidden="true" /> : <EyeOff className="size-3" aria-hidden="true" />}
                    {live ? "On site" : "Hidden"}
                  </span>

                  <span className="flex gap-1">
                    {live && (
                      <a
                        href={areaHref(c.slug)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`View ${c.name} on the site`}
                        title="View on the site"
                        className="grid size-8 place-items-center rounded-tight text-mint-300/50 transition-colors hover:bg-white/6 hover:text-mint"
                      >
                        <ExternalLink className="size-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(c)}
                      aria-label={`Edit ${c.name}`}
                      className="grid size-8 place-items-center rounded-tight text-mint-300/50 transition-colors hover:bg-white/6 hover:text-mint"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c)}
                      aria-label={`Delete ${c.name}`}
                      className="grid size-8 place-items-center rounded-tight text-mint-300/50 transition-colors hover:bg-signal-bad/12 hover:text-signal-bad"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit category" : "New category"}
          className="fixed inset-0 z-50 grid place-items-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <form
            onSubmit={save}
            className="u-scroll-slim relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-card border border-[color:var(--color-night-line)] bg-night p-6"
          >
            <header className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-[1.15rem] font-semibold text-mint-50">
                {editing ? "Edit category" : "New category"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid size-9 place-items-center rounded-tight text-mint-300/60 transition-colors hover:bg-white/6"
              >
                <X className="size-5" />
              </button>
            </header>

            <div className="flex flex-col gap-4">
              <TextField
                label="Name"
                required
                autoFocus
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Diabetes"
              />
              <TextField
                label="Slug"
                hint="Its page address: /therapeutics/<slug>. Left blank, it's made from the name."
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder={slugify(draft.name) || "diabetes"}
              />
              <TextAreaField
                label="Description"
                hint="Shown under the area's name on the site."
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-[0.78rem] font-medium text-mint-200/80">
                  Suppliers
                  <span className="ml-2 font-normal text-mint-300/45">
                    {draft.partner_slugs.length === 0
                      ? "none selected"
                      : `${draft.partner_slugs.length} selected — shown under this area on the site`}
                  </span>
                </legend>
                {suppliersAvailable ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PARTNER_LOGOS.map((p) => {
                      const on = draft.partner_slugs.includes(p.slug);
                      return (
                        <button
                          key={p.slug}
                          type="button"
                          aria-pressed={on}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              partner_slugs: on
                                ? draft.partner_slugs.filter((x) => x !== p.slug)
                                : [...draft.partner_slugs, p.slug],
                            })
                          }
                          className={cn(
                            "relative flex flex-col items-center gap-1.5 rounded-tight border p-2 text-[0.72rem] transition-colors",
                            on
                              ? "border-mint/70 bg-mint/15 text-mint-50"
                              : "border-[color:var(--color-night-line)] text-mint-200/60 hover:border-mint/30 hover:text-mint-100",
                          )}
                        >
                          <span className="relative block h-9 w-full rounded-[6px] bg-white">
                            <Image src={p.logo} alt="" fill sizes="120px" className="object-contain p-1.5" />
                          </span>
                          <span className="line-clamp-1">{p.name}</span>
                          {on && (
                            <Check
                              className="absolute right-1 top-1 size-4 rounded-full bg-mint p-0.5 text-mint-950"
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-tight border border-dashed border-signal-warn/40 px-4 py-3 text-[0.8rem] text-mint-200/70">
                    Run <code className="font-mono text-mint">0005_therapeutic_areas.sql</code> to assign suppliers.
                  </p>
                )}
              </fieldset>
            </div>

            <div className="mt-7 flex gap-3">
              <Button type="submit" variant="mint" loading={saving} className="flex-1">
                {editing ? "Save changes" : "Create category"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="border-[color:var(--color-night-line)] text-mint-100 hover:bg-white/6"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
