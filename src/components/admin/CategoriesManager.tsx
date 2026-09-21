"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { Panel } from "@/components/admin/Shell";
import { TextAreaField, TextField } from "@/components/ui/Field";
import {
  deleteCategory,
  listCategories,
  reorderCategories,
  saveCategory,
} from "@/lib/actions/catalog";
import { cn, slugify } from "@/lib/utils";
import type { Category } from "@/lib/types";

const BLANK = { name: "", slug: "", description: "" };

/**
 * Product categories. There's no publish switch: a category shows on the
 * site by itself as soon as one of its products is published, and hides
 * again when none are — the same rule as the catalogue as a whole.
 */
export default function CategoriesManager({
  initialCategories,
  configured,
  available,
}: {
  initialCategories: Category[];
  configured: boolean;
  /** False until migration 0004 has run. */
  available: boolean;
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
    setDraft({ name: c.name, slug: c.slug, description: c.description ?? "" });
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
      {configured && !available && (
        <div className="mb-5 rounded-card border border-signal-warn/30 bg-signal-warn/8 px-5 py-4 text-[0.85rem] leading-relaxed text-mint-100">
          Categories aren&apos;t set up in the database yet. Run{" "}
          <code className="font-mono text-[0.8rem] text-mint">supabase/migrations/0004_product_categories.sql</code>{" "}
          in Supabase → SQL Editor, then reload this page.
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[0.85rem] leading-relaxed text-mint-200/55">
          A category appears on the site — in the menu, the footer and as a tab on
          the products page — as soon as it has a published product, and hides
          again when it has none.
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
                ? "No categories yet. Create one — e.g. Therapeutics, Nutraceuticals, Cosmetics."
                : "Categories will appear here once the migration has run."}
          </p>
        </Panel>
      ) : (
        <Panel>
          <ul className="divide-y divide-[color:var(--color-night-line)]">
            {rows.map((c, i) => {
              const live = (c.published_count ?? 0) > 0;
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
                      ?category={c.slug}
                      <span className="text-mint-300/60">
                        {" · "}
                        {c.product_count ?? 0} {(c.product_count ?? 0) === 1 ? "product" : "products"}
                        {(c.product_count ?? 0) > 0 && `, ${c.published_count ?? 0} live`}
                      </span>
                    </p>
                    {c.description && (
                      <p className="mt-1.5 line-clamp-1 text-[0.82rem] text-mint-200/50">{c.description}</p>
                    )}
                  </div>

                  <span
                    title={
                      live
                        ? "Shown on the site because it has published products."
                        : "Hidden on the site until one of its products is published."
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
            className="relative w-full max-w-lg rounded-card border border-[color:var(--color-night-line)] bg-night p-6"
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
                placeholder="e.g. Therapeutics"
              />
              <TextField
                label="Slug"
                hint="Used in the link: /products?category=<slug>. Left blank, it's made from the name."
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder={slugify(draft.name) || "therapeutics"}
              />
              <TextAreaField
                label="Description"
                hint="Shown under the category's heading on the site."
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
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
