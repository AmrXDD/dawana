"use client";

import { useState } from "react";
import { toast } from "sonner";
import { emailDocument, saveDocument, type DocKind } from "@/lib/actions/documents";

export interface Delivery {
  to: string;
  note: string;
  pdf: File | null;
}

/**
 * Save and email for the document generators. Remembers the reference the
 * database issued, so saving again — or emailing after saving — updates that
 * document instead of minting a new number for the same paper.
 */
export function useSavedDocument(kind: DocKind, label: string) {
  const [savedRef, setSavedRef] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(input: Record<string, unknown>) {
    setSaving(true);
    try {
      const result = await saveDocument(kind, input, savedRef);
      if (!result.ok) throw new Error(result.error);
      setSavedRef(result.data.ref);
      toast.success(`${label} ${result.data.ref} saved.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Could not save the ${label.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  }

  /** Resolves true when the email went out. */
  async function email(input: Record<string, unknown>, delivery: Delivery) {
    const result = await emailDocument(kind, input, { ...delivery, existingRef: savedRef });
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    setSavedRef(result.data.ref);
    if (!result.data.sent) {
      toast.error(`${label} saved as ${result.data.ref}. ${result.data.error}`);
      return false;
    }
    toast.success(`${label} ${result.data.ref} sent to ${result.data.to.join(", ")}.`);
    return true;
  }

  return { savedRef, saving, save, email };
}
