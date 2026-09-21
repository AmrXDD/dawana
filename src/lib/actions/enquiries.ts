"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { ActionError, assertAdmin, run } from "@/lib/auth/admin";
import { inboxAddresses } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { enquiryReply } from "@/lib/email/templates";
import type { ContactMessage } from "@/lib/types";

/**
 * Answering website enquiries from the control room. Replies go out from the
 * site's sending address with the business inbox as reply-to and a blind
 * copy, so the conversation carries on in the normal mailbox.
 */

export async function replyToEnquiry(id: string, reply: string) {
  return run(async () => {
    const admin = await assertAdmin();
    const text = reply.trim();
    if (text.length < 2) throw new ActionError("Write a reply first.");
    if (text.length > 10_000) throw new ActionError("That reply is too long for one email.");

    const db = createAdminClient();
    const { data, error } = await db.from("contact_messages").select("*").eq("id", id).maybeSingle();
    if (error) throw new ActionError(error.message);
    if (!data) throw new ActionError("That enquiry no longer exists.");
    const message = data as ContactMessage;

    const inbox = inboxAddresses();
    const result = await sendEmail({
      kind: "enquiry.reply",
      to: message.email,
      replyTo: inbox[0],
      bcc: inbox,
      email: enquiryReply({
        enquiry: message,
        reply: text,
        sender: { name: admin.fullName || admin.username },
      }),
      related: { type: "contact_message", id },
      logBody: text,
      createdBy: admin.id,
    });

    if (result.status === "skipped") {
      throw new ActionError("Email isn't set up yet — add the Resend keys in the environment.");
    }
    if (result.status === "failed") throw new ActionError(`The reply didn't go: ${result.error}`);

    await db.from("contact_messages").update({ handled: true }).eq("id", id);

    return {
      sentAt: new Date().toISOString(),
      by: admin.fullName || admin.username,
    };
  });
}

export async function setEnquiryHandled(id: string, handled: boolean) {
  return run(async () => {
    await assertAdmin();
    const { error } = await createAdminClient()
      .from("contact_messages")
      .update({ handled })
      .eq("id", id);
    if (error) throw new ActionError(error.message);
  });
}
