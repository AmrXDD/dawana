import "server-only";
import { BRAND, CONTACT } from "@/lib/brand";
import { siteUrl } from "@/lib/email/config";
import { deliverableTotals, lineTotal, totals } from "@/lib/docs";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Contract, Party, Proposal, Receipt } from "@/lib/types";
import {
  button,
  buttons,
  C,
  callout,
  details,
  esc,
  eyebrow,
  figure,
  firstName,
  frame,
  heading,
  itemsTable,
  kuwaitTime,
  link,
  numbered,
  para,
  productCard,
  quote,
  signature,
  subheading,
  textDetails,
  textEmail,
} from "@/lib/email/layout";

export interface Rendered {
  subject: string;
  html: string;
  text: string;
}

// ─── Shared shapes ─────────────────────────────────────────────────────────

export interface ProductRef {
  name: string;
  slug: string;
  sku?: string | null;
  strength?: string | null;
  form?: string | null;
  pack_size?: string | null;
  manufacturer?: string | null;
  image_url?: string | null;
}

export interface EnquiryData {
  id?: string | null;
  name: string;
  email: string;
  organisation?: string | null;
  subject?: string | null;
  message: string;
  created_at?: string | null;
  product?: ProductRef | null;
}

export interface Sender {
  name: string;
  title?: string | null;
}

export function enquiryRef(id?: string | null) {
  return id ? `ENQ-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}` : null;
}

const productLine = (p: ProductRef) =>
  [p.strength, p.form, p.pack_size].filter(Boolean).join(" · ") || null;

const productUrl = (p: ProductRef) => `${siteUrl()}/products/${encodeURIComponent(p.slug)}`;

const productName = (p: ProductRef) => [p.name, p.strength].filter(Boolean).join(" ");

const card = (p: ProductRef) =>
  productCard({
    name: p.name,
    detail: productLine(p),
    sku: p.sku,
    manufacturer: p.manufacturer,
    image: p.image_url,
    href: productUrl(p),
  });

const partyLines = (p: Party) =>
  [esc(p.name), p.contact && esc(p.contact), p.address && esc(p.address), p.email && link(`mailto:${p.email}`, p.email)]
    .filter(Boolean)
    .join("<br>");

// ─── 1. Customer: enquiry acknowledgement ──────────────────────────────────

/** Excerpt only — the acknowledgement can be triggered by anyone typing an
 *  address into the public form, so it never carries a long free-text body. */
const EXCERPT = 600;

export function enquiryAck(e: EnquiryData): Rendered {
  const p = e.product;
  const ref = enquiryRef(e.id);
  const subject = p
    ? `Your enquiry about ${productName(p)} — ${BRAND.name}`
    : `We've received your message — ${BRAND.name}`;
  const excerpt = e.message.length > EXCERPT ? `${e.message.slice(0, EXCERPT).trimEnd()}…` : e.message;

  const body = [
    eyebrow(p ? "Product enquiry" : "Message received"),
    heading(`Thank you, ${firstName(e.name)}.`),
    para(
      p
        ? `Your enquiry about ${productName(p)} has reached our team. A member of the sales desk will confirm availability, supply and pricing within one business day — usually sooner.`
        : "Your message has reached the Dawana team. We reply to every enquiry within one business day — usually sooner.",
    ),
    p ? card(p) : "",
    quote(excerpt, "Your message"),
    details([
      ["Reference", ref ? `<span style="font-family:monospace;">${esc(ref)}</span>` : null],
      ["Subject", esc(e.subject || (p ? "Product enquiry" : "General enquiry"))],
      ["Organisation", e.organisation ? esc(e.organisation) : null],
      ["Received", esc(kuwaitTime(e.created_at ?? new Date()))],
    ]),
    para(
      `Need us sooner? Call ${esc(CONTACT.phonePrimary)} or reply to this email — it comes straight to the team.`,
      { raw: true },
    ),
    buttons(button(`${siteUrl()}/products`, "Explore the portfolio", "outline")),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: "We reply within one business day.", audience: "customer", body }),
    text: textEmail([
      `Thank you, ${firstName(e.name)}.`,
      "",
      p
        ? `Your enquiry about ${productName(p)} has reached our team. We'll confirm availability, supply and pricing within one business day.`
        : "Your message has reached the Dawana team. We reply to every enquiry within one business day.",
      p ? `\nProduct: ${productName(p)}${p.sku ? ` (SKU ${p.sku})` : ""}\n${productUrl(p)}` : null,
      "",
      "Your message:",
      excerpt,
      "",
      textDetails([
        ["Reference", ref],
        ["Subject", e.subject || (p ? "Product enquiry" : "General enquiry")],
        ["Organisation", e.organisation],
      ]),
      "",
      `Need us sooner? Call ${CONTACT.phonePrimary} or reply to this email.`,
    ]),
  };
}

// ─── 2. Owner: new enquiry ────────────────────────────────────────────────

export function enquiryOwner(e: EnquiryData): Rendered {
  const p = e.product;
  const ref = enquiryRef(e.id);
  const subject = p
    ? `Product enquiry: ${productName(p)} — ${e.name}`
    : `New enquiry from ${e.name}${e.subject ? ` — ${e.subject}` : ""}`;
  const replySubject = `Re: ${e.subject || (p ? `Your enquiry about ${productName(p)}` : "Your enquiry to Dawana")}`;
  const mailto = `mailto:${e.email}?subject=${encodeURIComponent(replySubject)}`;

  const body = [
    eyebrow(p ? "New product enquiry" : "New enquiry"),
    heading(`${e.name} wrote in.`),
    para(
      `Hit reply and your answer goes straight to ${esc(e.email)}, or answer from the control room so the reply is logged against the enquiry.`,
      { raw: true },
    ),
    details([
      ["From", esc(e.name)],
      ["Email", link(`mailto:${e.email}`, e.email)],
      ["Organisation", e.organisation ? esc(e.organisation) : null],
      ["Subject", esc(e.subject || (p ? "Product enquiry" : "General enquiry"))],
      ["Received", esc(kuwaitTime(e.created_at ?? new Date()))],
      ["Reference", ref ? esc(ref) : null],
    ]),
    p ? card(p) : "",
    quote(e.message, "Message"),
    buttons(
      button(mailto, `Reply to ${firstName(e.name)}`),
      button(`${siteUrl()}/admin/enquiries`, "Open in control room", "outline"),
    ),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: e.message.slice(0, 140), audience: "owner", body }),
    text: textEmail([
      `${e.name} wrote in via the website.`,
      "",
      textDetails([
        ["From", e.name],
        ["Email", e.email],
        ["Organisation", e.organisation],
        ["Subject", e.subject || (p ? "Product enquiry" : "General enquiry")],
        ["Product", p ? `${productName(p)}${p.sku ? ` (SKU ${p.sku})` : ""} — ${productUrl(p)}` : null],
        ["Received", kuwaitTime(e.created_at ?? new Date())],
        ["Reference", ref],
      ]),
      "",
      "Message:",
      e.message,
      "",
      `Reply to this email to answer ${e.email} directly, or open ${siteUrl()}/admin/enquiries`,
    ]),
  };
}

// ─── 3. Customer: reply written in the control room ───────────────────────

export function enquiryReply(input: { enquiry: EnquiryData; reply: string; sender: Sender }): Rendered {
  const e = input.enquiry;
  const original = e.subject || (e.product ? `Your enquiry about ${productName(e.product)}` : "Your enquiry to Dawana");
  const subject = original.startsWith("Re:") ? original : `Re: ${original}`;

  const body = [
    eyebrow("Reply from Dawana"),
    heading(original),
    para(input.reply),
    signature(input.sender.name, input.sender.title),
    `<div style="height:32px;"></div>`,
    e.product ? card(e.product) : "",
    quote(
      e.message,
      `You wrote${e.created_at ? ` · ${formatDate(e.created_at, "short")}` : ""}`,
    ),
    para("Reply to this email to continue the conversation.", { muted: true, size: 13 }),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: input.reply.slice(0, 140), audience: "customer", body }),
    text: textEmail([
      input.reply,
      "",
      input.sender.name,
      input.sender.title ? `${input.sender.title}, ${BRAND.legalName}` : BRAND.legalName,
      "",
      `— You wrote${e.created_at ? ` on ${formatDate(e.created_at, "short")}` : ""}:`,
      e.message
        .split("\n")
        .map((l) => `> ${l}`)
        .join("\n"),
    ]),
  };
}

// ─── 4–6. Customer: documents ─────────────────────────────────────────────

interface DocDelivery {
  /** Optional personal note typed by the sender. */
  note?: string | null;
  sender: Sender;
  /** True when a PDF copy is attached. */
  attached: boolean;
}

const attachedLine = (attached: boolean) =>
  attached ? " A PDF copy is attached for your records." : "";

export function receiptEmail(r: Receipt, d: DocDelivery): Rendered {
  const sums = totals(r.items, r.tax_rate);
  const money = (v: number) => formatMoney(v, r.currency);
  const subject = `Receipt ${r.ref} from ${BRAND.name}`;
  const name = r.bill_to?.name ? firstName(r.bill_to.name) : null;

  const rows = r.items
    .filter((i) => i.description || i.unit_price)
    .map((i) => [
      `${esc(i.description || "Item")}${i.discount ? `<br><span style="color:${C.inkFaint};font-size:12px;">${esc(i.discount)}% discount</span>` : ""}`,
      esc(i.quantity),
      esc(money(Number(i.unit_price) || 0)),
      esc(money(lineTotal(i))),
    ]);

  const body = [
    eyebrow("Payment receipt"),
    heading(`Receipt ${r.ref}`),
    para(`${name ? `Dear ${name}, thank` : "Thank"} you for your payment. Your receipt is below.${attachedLine(d.attached)}`),
    d.note ? quote(d.note, `A note from ${firstName(d.sender.name)}`) : "",
    figure("Amount received", money(sums.grand), `${r.payment_method} · ${formatDate(r.payment_date)}`),
    details([
      ["Receipt no.", `<span style="font-family:monospace;">${esc(r.ref)}</span>`],
      ["Payment date", esc(formatDate(r.payment_date))],
      ["Method", esc(r.payment_method)],
      ["Received from", r.bill_to ? partyLines(r.bill_to) : null],
    ]),
    rows.length
      ? itemsTable(["Description", "Qty", "Unit", "Amount"], rows, [
          ["Subtotal", money(sums.subtotal)],
          ...(r.tax_rate ? ([[`Tax ${r.tax_rate}%`, money(sums.tax)]] as [string, string][]) : []),
          ["Total paid", money(sums.grand), true],
        ])
      : "",
    r.notes ? quote(r.notes, "Notes") : "",
    r.authorized_by ? signature(r.authorized_by, "Authorised signatory") : signature(d.sender.name, d.sender.title),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: `${money(sums.grand)} received — thank you.`, audience: "customer", body }),
    text: textEmail([
      `${name ? `Dear ${name}, thank` : "Thank"} you for your payment.${attachedLine(d.attached)}`,
      d.note ? `\n${d.note}\n` : null,
      textDetails([
        ["Receipt no.", r.ref],
        ["Amount received", money(sums.grand)],
        ["Payment date", formatDate(r.payment_date)],
        ["Method", r.payment_method],
        ["Received from", r.bill_to?.name],
      ]),
      "",
      ...r.items
        .filter((i) => i.description || i.unit_price)
        .map((i) => `- ${i.description || "Item"} × ${i.quantity}: ${money(lineTotal(i))}`),
      r.tax_rate ? `Tax ${r.tax_rate}%: ${money(sums.tax)}` : null,
      `Total paid: ${money(sums.grand)}`,
      r.notes ? `\nNotes: ${r.notes}` : null,
    ]),
  };
}

export function contractEmail(c: Contract, d: DocDelivery): Rendered {
  const subject = `${c.title} — agreement ${c.ref} for review`;
  const who = c.counterparty?.name ? firstName(c.counterparty.name) : null;
  const clauses = (c.clauses ?? []).filter((x) => x.heading || x.body);

  const body = [
    eyebrow("Agreement for review"),
    heading(c.title),
    para(
      `${who ? `Dear ${who}, please` : "Please"} find the ${c.title.toLowerCase()} between ${BRAND.legalName} and ${c.counterparty?.name || "your organisation"} set out below for your review.${attachedLine(d.attached)}`,
    ),
    d.note ? quote(d.note, `A note from ${firstName(d.sender.name)}`) : "",
    details([
      ["Reference", `<span style="font-family:monospace;">${esc(c.ref)}</span>`],
      ["Between", `${esc(BRAND.legalName)}<br>and ${c.counterparty ? partyLines(c.counterparty) : "—"}`],
      ["Effective", esc(formatDate(c.effective_date))],
      ["Ends", c.end_date ? esc(formatDate(c.end_date)) : "Renews as set out in the terms"],
      ["Value", c.value ? esc(formatMoney(Number(c.value), c.currency)) : null],
      ["Governing law", esc(c.jurisdiction)],
    ]),
    clauses.length ? subheading("Terms") : "",
    ...clauses.map((x, i) => numbered(i + 1, x.heading || `Clause ${i + 1}`, x.body)),
    callout(
      `<strong>Next step:</strong> review the terms and reply with any comments. When you're ready, ${d.attached ? "sign the attached copy" : "we'll send a copy for signature"} and return it to ${link(`mailto:${CONTACT.email}`, CONTACT.email)}.`,
    ),
    signature(c.signatory_name || d.sender.name, c.signatory_title || d.sender.title),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: `Agreement ${c.ref} is ready for your review.`, audience: "customer", body }),
    text: textEmail([
      `${who ? `Dear ${who}, please` : "Please"} find ${c.title} (${c.ref}) below for your review.${attachedLine(d.attached)}`,
      d.note ? `\n${d.note}\n` : null,
      textDetails([
        ["Reference", c.ref],
        ["Between", `${BRAND.legalName} and ${c.counterparty?.name ?? "—"}`],
        ["Effective", formatDate(c.effective_date)],
        ["Ends", c.end_date ? formatDate(c.end_date) : null],
        ["Value", c.value ? formatMoney(Number(c.value), c.currency) : null],
        ["Governing law", c.jurisdiction],
      ]),
      "",
      ...clauses.map((x, i) => `${i + 1}. ${x.heading}\n${x.body}\n`),
      `Reply with any comments, or sign and return to ${CONTACT.email}.`,
      "",
      c.signatory_name || d.sender.name,
    ]),
  };
}

export function proposalEmail(p: Proposal, d: DocDelivery): Rendered {
  const sums = deliverableTotals(p.deliverables ?? [], p.tax_rate);
  const money = (v: number) => formatMoney(v, p.currency);
  const subject = `Proposal ${p.ref}: ${p.title}`;
  const who = p.client?.name ? firstName(p.client.name) : null;
  const sections = (p.sections ?? []).filter((s) => s.heading || s.body);
  const deliverables = (p.deliverables ?? []).filter((x) => x.name || x.amount);

  const body = [
    eyebrow("Commercial proposal"),
    heading(p.title),
    para(
      `${who ? `Dear ${who}, thank` : "Thank"} you for the opportunity. Our proposal is set out below.${attachedLine(d.attached)}`,
    ),
    d.note ? quote(d.note, `A note from ${firstName(d.sender.name)}`) : "",
    deliverables.length ? figure("Proposal value", money(sums.grand), p.valid_until ? `Valid until ${formatDate(p.valid_until)}` : undefined) : "",
    details([
      ["Reference", `<span style="font-family:monospace;">${esc(p.ref)}</span>`],
      ["Prepared for", p.client ? partyLines(p.client) : null],
      ["Prepared by", p.prepared_by ? esc(p.prepared_by) : null],
      ["Valid until", p.valid_until ? esc(formatDate(p.valid_until)) : null],
    ]),
    p.summary ? subheading("Summary") + para(p.summary) : "",
    ...sections.map((s, i) => numbered(i + 1, s.heading || `Section ${i + 1}`, s.body)),
    deliverables.length
      ? subheading("Investment") +
        itemsTable(
          ["Deliverable", "Amount"],
          deliverables.map((x) => [
            `<strong style="font-weight:600;">${esc(x.name || "Deliverable")}</strong>${x.detail ? `<br><span style="color:${C.inkSoft};font-size:12.5px;">${esc(x.detail)}</span>` : ""}`,
            esc(money(Number(x.amount) || 0)),
          ]),
          [
            ["Subtotal", money(sums.subtotal)],
            ...(p.tax_rate ? ([[`Tax ${p.tax_rate}%`, money(sums.tax)]] as [string, string][]) : []),
            ["Total", money(sums.grand), true],
          ],
        )
      : "",
    buttons(
      button(`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Re: Proposal ${p.ref}`)}`, "Reply to discuss"),
    ),
    signature(p.prepared_by || d.sender.name, d.sender.title),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: `${p.title} — our proposal for you.`, audience: "customer", body }),
    text: textEmail([
      `${who ? `Dear ${who}, thank` : "Thank"} you for the opportunity. Our proposal ${p.ref} is below.${attachedLine(d.attached)}`,
      d.note ? `\n${d.note}\n` : null,
      textDetails([
        ["Reference", p.ref],
        ["Prepared for", p.client?.name],
        ["Prepared by", p.prepared_by],
        ["Valid until", p.valid_until ? formatDate(p.valid_until) : null],
      ]),
      p.summary ? `\n${p.summary}` : null,
      "",
      ...sections.map((s, i) => `${i + 1}. ${s.heading}\n${s.body}\n`),
      ...deliverables.map((x) => `- ${x.name}: ${money(Number(x.amount) || 0)}`),
      deliverables.length ? `Total: ${money(sums.grand)}` : null,
    ]),
  };
}

// ─── 7. Owner: security and team alerts ───────────────────────────────────

export type AlertKind =
  | "lockout"
  | "member_added"
  | "password_reset"
  | "role_changed"
  | "access_off"
  | "access_on"
  | "member_removed";

const ALERTS: Record<AlertKind, { label: string; title: (who: string) => string; tone: "mint" | "warn" | "bad" }> = {
  lockout: { label: "Security alert", title: (w) => `${w} was locked out after repeated wrong passwords`, tone: "bad" },
  member_added: { label: "Team access", title: (w) => `${w} can now sign in to the control room`, tone: "mint" },
  password_reset: { label: "Security", title: (w) => `${w}'s password was changed`, tone: "warn" },
  role_changed: { label: "Team access", title: (w) => `${w}'s role was changed`, tone: "warn" },
  access_off: { label: "Team access", title: (w) => `${w}'s access was switched off`, tone: "warn" },
  access_on: { label: "Team access", title: (w) => `${w}'s access was switched back on`, tone: "mint" },
  member_removed: { label: "Team access", title: (w) => `${w} was removed from the control room`, tone: "bad" },
};

export function ownerAlert(input: {
  kind: AlertKind;
  /** The account the alert is about. */
  subject: string;
  /** Who made the change, when a person did. */
  actor?: string | null;
  rows?: [string, string | null | undefined][];
  note?: string;
  at?: Date;
}): Rendered {
  const a = ALERTS[input.kind];
  const title = a.title(input.subject);
  const subject = `[${BRAND.name}] ${title}`;
  const rows: [string, string | null | undefined][] = [
    ["Account", input.subject],
    ["Changed by", input.actor],
    ...(input.rows ?? []),
    ["When", kuwaitTime(input.at ?? new Date())],
  ];

  const body = [
    eyebrow(a.label, a.tone === "bad" ? C.bad : a.tone === "warn" ? C.warn : C.mint700),
    heading(title),
    input.note ? para(input.note) : "",
    details(rows.map(([k, v]) => [k, v ? esc(v) : null])),
    callout(
      input.kind === "lockout"
        ? "The account unlocks by itself after 15 minutes. If this wasn't someone on the team forgetting their password, reset it from Team access now."
        : "If you didn't expect this change, open Team access and review who can sign in.",
      input.kind === "lockout" ? "bad" : "mint",
    ),
    buttons(button(`${siteUrl()}/admin/team`, "Open Team access")),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: title, audience: "owner", body }),
    text: textEmail([title, "", input.note ?? null, textDetails(rows), "", `Team access: ${siteUrl()}/admin/team`]),
  };
}

// ─── 8. Test email ────────────────────────────────────────────────────────

export function testEmail(input: { sentBy: string; from: string; inbox: string[]; alerts: string[] }): Rendered {
  const subject = `${BRAND.name} email is set up`;
  const body = [
    eyebrow("Delivery check"),
    heading("Email is working."),
    para(
      `${input.sentBy} sent this test from the control room. If it reached you with the logo and colours intact, the website can send enquiry replies, documents and alerts.`,
    ),
    details([
      ["Sending as", esc(input.from)],
      ["Business inbox", esc(input.inbox.join(", "))],
      ["Alerts go to", esc(input.alerts.join(", "))],
      ["Sent", esc(kuwaitTime())],
    ]),
    buttons(button(`${siteUrl()}/admin/emails`, "See every email")),
  ].join("");

  return {
    subject,
    html: frame({ subject, preheader: "Resend is connected.", audience: "owner", body }),
    text: textEmail([
      "Email is working.",
      `${input.sentBy} sent this test from the control room.`,
      "",
      textDetails([
        ["Sending as", input.from],
        ["Business inbox", input.inbox.join(", ")],
        ["Alerts go to", input.alerts.join(", ")],
      ]),
    ]),
  };
}
