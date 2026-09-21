import "server-only";
import { BRAND, CONTACT } from "@/lib/brand";

/**
 * Email settings, all from the environment.
 *
 *   RESEND_API_KEY       required to send anything
 *   RESEND_FROM_EMAIL    sender on a domain verified in Resend, e.g.
 *                        noreply@dawa-na.com or "Dawana <noreply@dawa-na.com>"
 *   CONTACT_INBOX_EMAIL  the business inbox: new enquiries, and a copy of every
 *                        reply and document sent to a customer
 *   OWNER_ALERT_EMAIL    security and team alerts (defaults to the inbox)
 *
 * The two inbox settings accept a comma-separated list.
 */

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

/** Sender with a display name, whether or not the variable carries one. */
export function fromAddress() {
  const raw = (process.env.RESEND_FROM_EMAIL ?? `noreply@${BRAND.domain}`).trim();
  return raw.includes("<") ? raw : `${BRAND.name} <${raw}>`;
}

export function inboxAddresses() {
  const configured = list(process.env.CONTACT_INBOX_EMAIL);
  return configured.length ? configured : [CONTACT.email];
}

export function alertAddresses() {
  const configured = list(process.env.OWNER_ALERT_EMAIL);
  return configured.length ? configured : inboxAddresses();
}

/** Absolute origin for links and images inside emails. */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || BRAND.url).replace(/\/+$/, "");
}
