import "server-only";
import { headers } from "next/headers";
import { alertAddresses, inboxAddresses } from "@/lib/email/config";
import { sendEmail, sentRecently } from "@/lib/email/send";
import {
  enquiryAck,
  enquiryOwner,
  ownerAlert,
  type AlertKind,
  type EnquiryData,
} from "@/lib/email/templates";

/** One acknowledgement per address per window, however often the form is sent. */
const ACK_WINDOW_MINUTES = 10;

/**
 * A website enquiry: the business inbox gets the full message (reply goes
 * straight to the customer), the customer gets an acknowledgement.
 */
export async function sendEnquiryEmails(e: EnquiryData) {
  const related = e.id ? { type: "contact_message", id: e.id } : undefined;

  const owner = await sendEmail({
    kind: "enquiry.owner",
    to: inboxAddresses(),
    replyTo: e.email,
    email: enquiryOwner(e),
    related,
  });

  const customer = (await sentRecently("enquiry.ack", e.email, ACK_WINDOW_MINUTES))
    ? ({ status: "skipped", reason: "Acknowledged recently." } as const)
    : await sendEmail({
        kind: "enquiry.ack",
        to: e.email,
        replyTo: inboxAddresses()[0],
        email: enquiryAck(e),
        related,
      });

  return { owner, customer };
}

/** Where a control-room request came from, for security alerts. */
async function requestOrigin() {
  try {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
    const city = h.get("x-vercel-ip-city");
    const country = h.get("x-vercel-ip-country");
    const place = [city && decodeURIComponent(city), country].filter(Boolean).join(", ");
    return { ip, place: place || null, agent: h.get("user-agent") };
  } catch {
    return { ip: null, place: null, agent: null };
  }
}

/** Security and team-access alerts to the owner. Never throws. */
export async function alertOwner(input: {
  kind: AlertKind;
  subject: string;
  actor?: string | null;
  rows?: [string, string | null | undefined][];
  note?: string;
  relatedId?: string;
  createdBy?: string | null;
}) {
  const origin = await requestOrigin();
  return sendEmail({
    kind: `alert.${input.kind}`,
    to: alertAddresses(),
    email: ownerAlert({
      kind: input.kind,
      subject: input.subject,
      actor: input.actor,
      note: input.note,
      rows: [
        ...(input.rows ?? []),
        ["From IP", origin.ip],
        ["Location", origin.place],
        ["Browser", origin.agent?.slice(0, 120)],
      ],
    }),
    related: input.relatedId ? { type: "admin_account", id: input.relatedId } : undefined,
    createdBy: input.createdBy,
  });
}
