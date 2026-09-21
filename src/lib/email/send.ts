import "server-only";
import { Resend } from "resend";
import { createAdminClient, isAdminDataConfigured } from "@/lib/supabase/server";
import { fromAddress, isEmailConfigured } from "@/lib/email/config";
import type { Rendered } from "@/lib/email/templates";

let client: Resend | null = null;

function resend() {
  if (!client) client = new Resend(process.env.RESEND_API_KEY);
  return client;
}

export interface SendInput {
  /** Log key, e.g. "enquiry.ack" or "document.receipts". */
  kind: string;
  to: string | string[];
  email: Rendered;
  replyTo?: string | string[];
  bcc?: string[];
  attachments?: { filename: string; content: Buffer }[];
  related?: { type: string; id: string };
  /** Plain-text body worth keeping in the log (replies). */
  logBody?: string;
  createdBy?: string | null;
}

export type SendResult =
  | { status: "sent"; id: string | null }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string };

/**
 * Sends one email through Resend and records it in email_log.
 *
 * Never throws: the caller's real work (saving an enquiry, changing a
 * password) must not fail because a mail provider hiccupped. Callers that
 * need to tell a person about a failure read the returned status.
 */
export async function sendEmail(input: SendInput): Promise<SendResult> {
  const to = (Array.isArray(input.to) ? input.to : [input.to]).filter(Boolean);
  // Never send a copy to someone who is already a recipient.
  const bcc = input.bcc?.filter((b) => !to.some((t) => t.toLowerCase() === b.toLowerCase()));

  let result: SendResult;

  if (!isEmailConfigured()) {
    result = { status: "skipped", reason: "Email isn't configured (RESEND_API_KEY / RESEND_FROM_EMAIL)." };
  } else if (to.length === 0) {
    result = { status: "skipped", reason: "No recipient." };
  } else {
    try {
      const { data, error } = await resend().emails.send({
        from: fromAddress(),
        to,
        subject: input.email.subject,
        html: input.email.html,
        text: input.email.text,
        replyTo: input.replyTo,
        bcc: bcc?.length ? bcc : undefined,
        attachments: input.attachments,
        tags: [{ name: "kind", value: input.kind.replace(/[^A-Za-z0-9_-]/g, "_") }],
      });
      result = error
        ? { status: "failed", error: error.message }
        : { status: "sent", id: data?.id ?? null };
    } catch (e) {
      result = { status: "failed", error: e instanceof Error ? e.message : "Unknown email error." };
    }
  }

  if (result.status === "failed") console.error(`[email] ${input.kind} to ${to.join(", ")}: ${result.error}`);

  await logEmail(input, to, result);
  return result;
}

async function logEmail(input: SendInput, to: string[], result: SendResult) {
  if (!isAdminDataConfigured()) return;
  try {
    // Best-effort: before migration 0003 runs the table doesn't exist, and
    // that must never surface to the person sending.
    await createAdminClient()
      .from("email_log")
      .insert({
        kind: input.kind,
        to_email: to.join(", ") || "—",
        subject: input.email.subject,
        status: result.status,
        provider_id: result.status === "sent" ? result.id : null,
        error: result.status === "failed" ? result.error : result.status === "skipped" ? result.reason : null,
        related_type: input.related?.type ?? null,
        related_id: input.related?.id ?? null,
        body: input.logBody ?? null,
        created_by: input.createdBy ?? null,
      });
  } catch {
    /* ignore */
  }
}

/**
 * True when this address was already sent this kind of email recently.
 * Stops the public form being used to flood someone's inbox with
 * acknowledgements. Fails open if the log isn't available.
 */
export async function sentRecently(kind: string, to: string, minutes: number) {
  if (!isAdminDataConfigured()) return false;
  try {
    const since = new Date(Date.now() - minutes * 60_000).toISOString();
    const { count, error } = await createAdminClient()
      .from("email_log")
      .select("id", { count: "exact", head: true })
      .eq("kind", kind)
      .ilike("to_email", to.replace(/[\\%_]/g, (m) => `\\${m}`))
      .eq("status", "sent")
      .gte("created_at", since);
    return !error && (count ?? 0) > 0;
  } catch {
    return false;
  }
}

/**
 * For Site Health: does Resend accept the key, and is the sending domain
 * verified? A sending-only key can't list domains — that still proves the
 * key is real, so it counts as healthy.
 */
export async function probeResend(): Promise<{ ok: boolean; detail: string }> {
  const domain = fromAddress().match(/@([^>\s]+)/)?.[1]?.toLowerCase() ?? null;
  try {
    const { data, error } = await resend().domains.list();
    if (error) {
      if (error.name === "restricted_api_key") {
        return { ok: true, detail: `Key accepted (sending-only, so domain status can't be read). Sending as ${fromAddress()}.` };
      }
      return { ok: false, detail: `Resend rejected the key: ${error.message}` };
    }
    const match = data?.data.find((d) => d.name.toLowerCase() === domain);
    if (!match) return { ok: false, detail: `${domain ?? "The sending domain"} isn't added in Resend, so mail will be refused.` };
    if (match.status !== "verified") return { ok: false, detail: `${match.name} is ${match.status.replace(/_/g, " ")} in Resend — finish its DNS records.` };
    return { ok: true, detail: `${match.name} is verified. Sending as ${fromAddress()}.` };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : "Couldn't reach Resend." };
  }
}
