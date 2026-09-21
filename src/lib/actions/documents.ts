"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { ActionError, assertAdmin, run, type AdminIdentity } from "@/lib/auth/admin";
import { docRef } from "@/lib/utils";
import { inboxAddresses } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { contractEmail, proposalEmail, receiptEmail } from "@/lib/email/templates";
import type { Contract, Proposal, Receipt } from "@/lib/types";

/**
 * Saves a generated receipt, contract or proposal, and sends one to the
 * customer by email.
 *
 * The sequence number comes from next_doc_seq() inside the database, so two
 * people saving at the same moment can never mint the same reference. Once a
 * document has a reference, saving again updates it rather than minting a
 * second number for the same paper.
 */

const KINDS = {
  receipts: {
    prefix: "RCP",
    fields: [
      "payment_date", "from_party", "bill_to", "items", "payment_method",
      "currency", "tax_rate", "notes", "authorized_by",
    ],
  },
  contracts: {
    prefix: "CTR",
    fields: [
      "title", "counterparty", "effective_date", "end_date", "jurisdiction",
      "value", "currency", "clauses", "signatory_name", "signatory_title",
    ],
  },
  proposals: {
    prefix: "PRP",
    fields: [
      "title", "client", "prepared_by", "valid_until", "summary", "sections",
      "deliverables", "currency", "tax_rate",
    ],
  },
} as const;

export type DocKind = keyof typeof KINDS;

async function persist(
  kind: DocKind,
  input: Record<string, unknown>,
  admin: AdminIdentity,
  existingRef?: string | null,
) {
  const spec = KINDS[kind];
  if (!spec) throw new ActionError("Unknown document type.");

  const db = createAdminClient();
  const fields: Record<string, unknown> = {};
  for (const key of spec.fields) if (key in input) fields[key] = input[key];

  if (existingRef) {
    const { data, error } = await db
      .from(kind)
      .update(fields)
      .eq("ref", existingRef)
      .select("*")
      .maybeSingle();
    if (error) throw new ActionError(error.message);
    if (data) return data as Record<string, unknown>;
    // The row was deleted in the meantime — fall through and mint a new one.
  }

  const year = new Date().getFullYear();
  const { data: seq, error: seqError } = await db.rpc("next_doc_seq", {
    p_kind: kind,
    p_year: year,
  });
  if (seqError) throw new ActionError(seqError.message);

  const ref = docRef(spec.prefix, seq as number, year);
  const { data, error } = await db
    .from(kind)
    .insert({ ...fields, ref, seq, status: "draft", created_by: admin.id })
    .select("*")
    .single();
  if (error) throw new ActionError(error.message);
  return data as Record<string, unknown>;
}

export async function saveDocument(
  kind: DocKind,
  input: Record<string, unknown>,
  existingRef?: string | null,
) {
  return run(async () => {
    const admin = await assertAdmin("documents");
    const row = await persist(kind, input, admin, existingRef);
    return { ref: row.ref as string };
  });
}

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const MAX_PDF_BYTES = 8 * 1024 * 1024;

/**
 * Saves the document as it stands, then emails it to the customer with the
 * full contents in the message and, optionally, the PDF the sender printed.
 * The business inbox gets a blind copy of everything that goes out.
 */
export async function emailDocument(
  kind: DocKind,
  input: Record<string, unknown>,
  delivery: { existingRef?: string | null; to: string; note?: string; pdf?: File | null },
) {
  return run(async () => {
    const admin = await assertAdmin("documents");

    const to = delivery.to
      .split(/[,;\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (to.length === 0) throw new ActionError("Add the email address to send it to.");
    if (to.length > 5) throw new ActionError("Send to five addresses at most.");
    const bad = to.find((t) => !EMAIL.test(t));
    if (bad) throw new ActionError(`“${bad}” doesn't look like an email address.`);

    const pdf = delivery.pdf && delivery.pdf.size > 0 ? delivery.pdf : null;
    if (pdf) {
      if (pdf.size > MAX_PDF_BYTES) throw new ActionError("The PDF is over 8 MB — try printing it again without backgrounds.");
      if (pdf.type && pdf.type !== "application/pdf") throw new ActionError("The attachment has to be a PDF.");
    }

    const row = await persist(kind, input, admin, delivery.existingRef);
    const ref = row.ref as string;
    const note = delivery.note?.trim().slice(0, 2000) || null;
    const sender = { name: admin.fullName || admin.username };
    const d = { note, sender, attached: Boolean(pdf) };

    const email =
      kind === "receipts"
        ? receiptEmail(row as unknown as Receipt, d)
        : kind === "contracts"
          ? contractEmail(row as unknown as Contract, d)
          : proposalEmail(row as unknown as Proposal, d);

    const inbox = inboxAddresses();
    const result = await sendEmail({
      kind: `document.${kind}`,
      to,
      replyTo: inbox[0],
      bcc: inbox,
      email,
      attachments: pdf ? [{ filename: `${ref}.pdf`, content: Buffer.from(await pdf.arrayBuffer()) }] : undefined,
      related: { type: kind, id: String(row.id) },
      logBody: note ?? undefined,
      createdBy: admin.id,
    });

    if (result.status !== "sent") {
      return {
        ref,
        sent: false as const,
        error:
          result.status === "skipped"
            ? "Email isn't set up yet — add the Resend keys in the environment."
            : `The email didn't go: ${result.error}`,
      };
    }

    if (row.status === "draft") {
      await createAdminClient().from(kind).update({ status: "sent" }).eq("id", row.id);
    }

    return { ref, sent: true as const, to };
  });
}
