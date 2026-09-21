"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileUp, Send, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { TextAreaField, TextField } from "@/components/ui/Field";
import type { Delivery } from "@/components/admin/useSavedDocument";

/**
 * Send a receipt, contract or proposal to the customer. The email carries
 * the full document; attaching the printed PDF is optional.
 */
export default function EmailDocumentDialog({
  label,
  defaultTo,
  onClose,
  onSend,
}: {
  label: string;
  defaultTo: string;
  onClose: () => void;
  onSend: (delivery: Delivery) => Promise<boolean>;
}) {
  const [to, setTo] = useState(defaultTo);
  const [note, setNote] = useState("");
  const [pdf, setPdf] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !sending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, sending]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    const sent = await onSend({ to, note, pdf });
    setSending(false);
    if (sent) onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Email ${label.toLowerCase()}`}
      data-print="hide"
      className="fixed inset-0 z-50 grid place-items-center p-4 print:hidden"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !sending && onClose()}
        aria-hidden="true"
      />

      <form
        onSubmit={submit}
        className="relative w-full max-w-lg rounded-card border border-[color:var(--color-night-line)] bg-night p-6"
      >
        <header className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-[1.15rem] font-semibold text-mint-50">Email {label.toLowerCase()}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-tight text-mint-300/60 transition-colors hover:bg-white/6"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex flex-col gap-4">
          <TextField
            label="To"
            required
            autoFocus
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="name@company.com"
            hint="Separate several addresses with commas."
          />
          <TextAreaField
            label="Personal note"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional — shown above the document."
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-[0.78rem] font-medium text-mint-200/80">PDF copy</span>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
            />
            <div className="flex items-center gap-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInput.current?.click()}
                className="border-[color:var(--color-night-line)] text-mint-100 hover:bg-white/6"
              >
                <FileUp className="size-3.5" aria-hidden="true" />
                {pdf ? "Change PDF" : "Attach PDF"}
              </Button>
              {pdf && (
                <span className="flex min-w-0 items-center gap-2 text-[0.8rem] text-mint-100">
                  <span className="truncate">{pdf.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPdf(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    aria-label="Remove PDF"
                    className="text-mint-300/60 hover:text-signal-bad"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              )}
            </div>
            <p className="text-[0.72rem] leading-snug text-mint-300/45">
              Optional. Use Print / PDF → Save as PDF, then attach it here. The email already contains the full document.
            </p>
          </div>

          <p className="rounded-tight bg-white/3 px-4 py-3 text-[0.78rem] leading-relaxed text-mint-200/60">
            The {label.toLowerCase()} is saved first, then sent from the Dawana address. Replies come back to the
            business inbox, which also gets a copy.
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={sending} className="text-mint-100 hover:bg-white/6">
            Cancel
          </Button>
          <Button type="submit" variant="mint" loading={sending} disabled={!to.trim()}>
            <Send className="size-3.5" aria-hidden="true" />
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
