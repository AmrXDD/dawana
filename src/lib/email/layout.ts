import "server-only";
import { BRAND, CONTACT, EMAIL_SIGNATURE } from "@/lib/brand";
import { siteUrl } from "@/lib/email/config";

/**
 * The Dawana email kit.
 *
 * Mail clients ignore most modern CSS, so everything here is table layout
 * with inline styles — the same bone paper, deep-teal masthead and mint rule
 * as the website, in a form Gmail, Outlook and Apple Mail all render alike.
 *
 * Every block returns an HTML string. Anything that came from a person
 * (names, messages, document fields) goes through `esc` before it lands in
 * markup — no exceptions.
 */

export const C = {
  bone: "#f5f2ed",
  paper: "#ffffff",
  deep: "#035a51",
  deepInk: "#04221f",
  mint: "#5cbca7",
  mint50: "#f0faf7",
  mint100: "#dbf3ec",
  mint700: "#266e5f",
  ink: "#04221f",
  inkSoft: "#3d5a55",
  inkFaint: "#7d928d",
  hairline: "#e1e9e6",
  warn: "#b7791f",
  warnBg: "#fdf6e7",
  bad: "#b42318",
  badBg: "#fdf0ee",
} as const;

const SANS = "'Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
const DISPLAY = "'Bricolage Grotesque','Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono','SFMono-Regular',Menlo,Consolas,monospace";

export function esc(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escapes and keeps the writer's line breaks. */
export function escLines(value: unknown) {
  return esc(value).replace(/\r?\n/g, "<br>");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

/** Dates and times in Kuwait, where the business runs. */
export function kuwaitTime(input: string | Date = new Date()) {
  const d = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuwait",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d) + " (Kuwait)";
}

// ─── Blocks ────────────────────────────────────────────────────────────────

export function eyebrow(text: string, color: string = C.mint700) {
  return `<p style="margin:0 0 10px;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.16em;text-transform:uppercase;color:${color};">${esc(text)}</p>`;
}

export function heading(text: string) {
  return `<h1 style="margin:0 0 16px;font-family:${DISPLAY};font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.01em;color:${C.deep};">${esc(text)}</h1>`;
}

export function subheading(text: string) {
  return `<h2 style="margin:32px 0 12px;font-family:${DISPLAY};font-size:17px;line-height:24px;font-weight:700;color:${C.deep};">${esc(text)}</h2>`;
}

/** Body copy. Pass `raw` only for strings built from other blocks. */
export function para(text: string, opts: { raw?: boolean; muted?: boolean; size?: number } = {}) {
  const size = opts.size ?? 15;
  return `<p style="margin:0 0 16px;font-family:${SANS};font-size:${size}px;line-height:${Math.round(size * 1.65)}px;color:${opts.muted ? C.inkFaint : C.inkSoft};">${opts.raw ? text : escLines(text)}</p>`;
}

export function link(href: string, label: string) {
  return `<a href="${esc(href)}" style="color:${C.deep};text-decoration:underline;text-underline-offset:3px;">${esc(label)}</a>`;
}

/** Bulletproof pill button — a table cell, so Outlook draws it too. */
export function button(href: string, label: string, tone: "deep" | "outline" = "deep") {
  const solid = tone === "deep";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:4px 8px 4px 0;">
  <tr><td style="border-radius:999px;background:${solid ? C.deep : C.paper};${solid ? "" : `border:1px solid ${C.hairline};`}">
    <a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:14px;line-height:18px;font-weight:600;color:${solid ? C.mint50 : C.deep};text-decoration:none;border-radius:999px;">${esc(label)}&nbsp;&nbsp;&#8599;</a>
  </td></tr></table>`;
}

export function buttons(...html: string[]) {
  return `<div style="margin:28px 0 8px;">${html.join("")}</div>`;
}

/** Label / value rows. Values are HTML — escape them at the call site. */
export function details(rows: [label: string, valueHtml: string | null | undefined][]) {
  const body = rows
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(
      ([label, value], i) => `<tr>
  <td valign="top" style="padding:12px 16px 12px 0;${i ? `border-top:1px solid ${C.hairline};` : ""}width:36%;font-family:${MONO};font-size:10.5px;line-height:18px;letter-spacing:0.14em;text-transform:uppercase;color:${C.inkFaint};">${esc(label)}</td>
  <td valign="top" style="padding:12px 0;${i ? `border-top:1px solid ${C.hairline};` : ""}font-family:${SANS};font-size:14px;line-height:21px;color:${C.ink};">${value}</td>
</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;border-top:1px solid ${C.hairline};border-bottom:1px solid ${C.hairline};">${body}</table>`;
}

/** Someone's own words, set apart with the mint rule. */
export function quote(text: string, label?: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td style="border-left:3px solid ${C.mint};background:${C.mint50};padding:18px 22px;border-radius:0 12px 12px 0;">
    ${label ? eyebrow(label) : ""}
    <p style="margin:0;font-family:${SANS};font-size:14.5px;line-height:23px;color:${C.ink};">${escLines(text)}</p>
  </td></tr></table>`;
}

export function callout(html: string, tone: "mint" | "warn" | "bad" = "mint") {
  const [bg, border, color] =
    tone === "warn"
      ? [C.warnBg, "#f1dfb5", C.warn]
      : tone === "bad"
        ? [C.badBg, "#f3cfc9", C.bad]
        : [C.mint50, C.mint100, C.mint700];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td style="background:${bg};border:1px solid ${border};border-radius:12px;padding:16px 20px;font-family:${SANS};font-size:13.5px;line-height:21px;color:${color};">${html}</td></tr></table>`;
}

/** A single big figure — the amount on a receipt, the total on a proposal. */
export function figure(label: string, value: string, sub?: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td style="background:${C.deep};border-radius:16px;padding:24px 26px;">
    <p style="margin:0 0 6px;font-family:${MONO};font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:${C.mint};">${esc(label)}</p>
    <p style="margin:0;font-family:${DISPLAY};font-size:32px;line-height:38px;font-weight:700;color:${C.mint50};">${esc(value)}</p>
    ${sub ? `<p style="margin:6px 0 0;font-family:${SANS};font-size:13px;line-height:19px;color:#b9e6d9;">${esc(sub)}</p>` : ""}
  </td></tr></table>`;
}

/** Itemised table with right-aligned money and a totals block. */
export function itemsTable(
  head: string[],
  rows: string[][],
  totals: [label: string, value: string, strong?: boolean][],
) {
  const cell = (v: string, i: number, isHead = false) => {
    const right = i > 0;
    return `<td valign="top" align="${right ? "right" : "left"}" style="padding:${isHead ? "0 0 10px" : "12px 0"};${right ? "padding-left:12px;" : ""}${isHead ? "" : `border-top:1px solid ${C.hairline};`}font-family:${isHead ? MONO : SANS};font-size:${isHead ? "10px" : "13.5px"};line-height:${isHead ? "14px" : "20px"};${isHead ? `letter-spacing:0.14em;text-transform:uppercase;color:${C.inkFaint};` : `color:${C.ink};`}${right && !isHead ? "white-space:nowrap;" : ""}">${v}</td>`;
  };
  const totalRows = totals
    .map(
      ([label, value, strong]) => `<tr>
  <td colspan="${head.length - 1}" align="right" style="padding:${strong ? "12px" : "6px"} 12px 0 0;${strong ? `border-top:1px solid ${C.hairline};` : ""}font-family:${strong ? SANS : MONO};font-size:${strong ? "14px" : "10.5px"};${strong ? `font-weight:700;color:${C.deep};` : `letter-spacing:0.14em;text-transform:uppercase;color:${C.inkFaint};`}">${esc(label)}</td>
  <td align="right" style="padding:${strong ? "12px" : "6px"} 0 0;${strong ? `border-top:1px solid ${C.hairline};` : ""}font-family:${SANS};font-size:${strong ? "16px" : "13.5px"};${strong ? `font-weight:700;color:${C.deep};` : `color:${C.ink};`}white-space:nowrap;">${esc(value)}</td>
</tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px;">
  <tr>${head.map((h, i) => cell(esc(h), i, true)).join("")}</tr>
  ${rows.map((r) => `<tr>${r.map((v, i) => cell(v, i)).join("")}</tr>`).join("")}
  <tr><td colspan="${head.length}" style="padding-top:6px;border-top:1px solid ${C.hairline};font-size:0;line-height:0;">&nbsp;</td></tr>
  ${totalRows}
</table>`;
}

/** Product summary card for product enquiries. */
export function productCard(p: {
  name: string;
  detail?: string | null;
  sku?: string | null;
  manufacturer?: string | null;
  image?: string | null;
  href?: string | null;
}) {
  const image = p.image
    ? `<td width="88" valign="top" style="padding-right:18px;"><img src="${esc(p.image)}" width="88" height="88" alt="" style="display:block;width:88px;height:88px;object-fit:cover;border-radius:12px;background:${C.bone};border:0;"></td>`
    : `<td width="56" valign="top" style="padding-right:18px;"><div style="width:56px;height:56px;border-radius:999px;background:${C.deep};text-align:center;line-height:56px;font-family:${DISPLAY};font-size:20px;font-weight:700;color:${C.mint};">${esc(p.name.slice(0, 1).toUpperCase())}</div></td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
  <tr><td style="border:1px solid ${C.hairline};border-radius:16px;padding:18px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      ${image}
      <td valign="top">
        ${eyebrow("Product")}
        <p style="margin:0;font-family:${DISPLAY};font-size:17px;line-height:23px;font-weight:700;color:${C.deep};">${esc(p.name)}</p>
        ${p.detail ? `<p style="margin:4px 0 0;font-family:${SANS};font-size:13px;line-height:19px;color:${C.inkSoft};">${esc(p.detail)}</p>` : ""}
        ${p.manufacturer ? `<p style="margin:4px 0 0;font-family:${SANS};font-size:13px;line-height:19px;color:${C.inkSoft};">${esc(p.manufacturer)}</p>` : ""}
        ${p.sku ? `<p style="margin:8px 0 0;font-family:${MONO};font-size:11px;letter-spacing:0.08em;color:${C.inkFaint};">SKU ${esc(p.sku)}</p>` : ""}
        ${p.href ? `<p style="margin:10px 0 0;font-family:${SANS};font-size:13px;">${link(p.href, "View product")}</p>` : ""}
      </td>
    </tr></table>
  </td></tr></table>`;
}

/** Numbered clause or section — heading, then body. */
export function numbered(index: number, title: string, body: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">
  <tr>
    <td width="34" valign="top" style="font-family:${MONO};font-size:11px;line-height:22px;letter-spacing:0.1em;color:${C.mint};">${String(index).padStart(2, "0")}</td>
    <td valign="top">
      <p style="margin:0 0 4px;font-family:${SANS};font-size:14.5px;line-height:22px;font-weight:600;color:${C.deep};">${esc(title)}</p>
      <p style="margin:0;font-family:${SANS};font-size:13.5px;line-height:21px;color:${C.inkSoft};">${escLines(body)}</p>
    </td>
  </tr></table>`;
}

/**
 * Dr. Bisher's signature card: his photo, then name, title and company, a
 * mint rule, and his direct lines. Icons are PNGs on the live site because
 * Gmail and Outlook drop inline SVG.
 */
export function signatureCard() {
  const s = EMAIL_SIGNATURE;
  const site = siteUrl();
  const icon = (name: string) =>
    `<img src="${esc(site)}/brand/email/icon-${name}.png" width="16" height="16" alt="" style="display:block;width:16px;height:16px;border:0;">`;
  const row = (name: string, html: string) => `<tr>
    <td width="26" valign="top" style="padding:4px 0;">${icon(name)}</td>
    <td valign="top" style="padding:3px 0;font-family:${SANS};font-size:13px;line-height:19px;color:${C.ink};">${html}</td>
  </tr>`;
  const plainLink = (href: string, label: string) =>
    `<a href="${esc(href)}" style="color:${C.ink};text-decoration:underline;text-decoration-color:${C.mint};text-underline-offset:3px;">${esc(label)}</a>`;
  const phones = s.phones
    .map((p) => plainLink(`tel:${p.replace(/[^+\d]/g, "")}`, p))
    .join(`<span style="color:${C.inkFaint};">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`);

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0;border-top:1px solid ${C.hairline};">
  <tr><td style="padding-top:24px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td width="86" valign="top" style="padding-right:22px;">
        <img src="${esc(site)}${s.photo}" width="86" height="171" alt="${esc(s.name)}" style="display:block;width:86px;height:171px;border-radius:12px;border:0;background:${C.bone};">
      </td>
      <td valign="top">
        <p style="margin:0;font-family:${DISPLAY};font-size:19px;line-height:25px;font-weight:700;letter-spacing:-0.01em;color:${C.deep};">${esc(s.name)}</p>
        <p style="margin:3px 0 0;font-family:${SANS};font-size:13.5px;line-height:20px;font-weight:600;color:${C.mint700};">${esc(s.title)}</p>
        <p style="margin:1px 0 0;font-family:${SANS};font-size:13px;line-height:19px;color:${C.inkSoft};">${esc(s.company)}</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 12px;"><tr>
          <td width="40" style="height:2px;background:${C.mint};font-size:0;line-height:0;">&nbsp;</td>
        </tr></table>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
          ${row("phone", phones)}
          ${row("mail", plainLink(`mailto:${s.email}`, s.email))}
          ${row("web", plainLink(`https://${s.website}`, s.website))}
          ${row("pin", esc(s.address))}
        </table>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="padding-top:22px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="height:2px;background:${C.deep};font-size:0;line-height:0;">&nbsp;</td>
  </tr></table></td></tr>
</table>`;
}

/** The same signature for the plain-text version of an email. */
export function textSignature() {
  const s = EMAIL_SIGNATURE;
  return [
    "--",
    s.name,
    s.title,
    s.company,
    "",
    `T  ${s.phones.join(" | ")}`,
    `E  ${s.email}`,
    `W  ${s.website}`,
    `A  ${s.address}`,
  ].join("\n");
}

// ─── Frame ─────────────────────────────────────────────────────────────────

export interface Frame {
  /** Hidden inbox preview line. */
  preheader: string;
  /** Masthead label. Defaults to the date for customers, "Control room" for the business. */
  label?: string;
  body: string;
  /** Who this email is for — changes the small print. */
  audience: "customer" | "owner";
  /** Title for the <title> tag. */
  subject: string;
}

export function frame({ preheader, label, body, audience, subject }: Frame) {
  const site = siteUrl();
  const masthead =
    label ??
    (audience === "owner"
      ? "Control room"
      : new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuwait", day: "numeric", month: "long", year: "numeric" }).format(new Date()));
  const domain = site.replace(/^https?:\/\//, "");
  const smallPrint =
    audience === "owner"
      ? `Sent by the ${esc(BRAND.name)} website to the business inbox. Manage enquiries and alerts in the ${link(`${site}/admin`, "control room")}.`
      : `You're receiving this because you're in touch with ${esc(BRAND.legalName)} via ${link(site, domain)}.`;

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${C.deep}; }
  @media (max-width: 620px) {
    .dw-pad { padding-left:24px !important; padding-right:24px !important; }
    .dw-outer { padding:16px 8px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.bone};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(preheader)}${"&#8199;&#65279;&#847; ".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bone};">
  <tr><td align="center" class="dw-outer" style="padding:36px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

      <!-- Masthead -->
      <tr><td class="dw-pad" style="background:${C.deep};border-radius:20px 20px 0 0;padding:26px 40px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td valign="middle"><a href="${esc(site)}"><img src="${esc(site)}/brand/dawana-wordmark-light.png" width="124" height="54" alt="${esc(BRAND.name)}" style="display:block;width:124px;height:auto;border:0;"></a></td>
          <td valign="middle" align="right" style="font-family:${MONO};font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:${C.mint};">${esc(masthead)}</td>
        </tr></table>
      </td></tr>
      <tr><td style="height:3px;background:${C.mint};font-size:0;line-height:0;">&nbsp;</td></tr>

      <!-- Body -->
      <tr><td class="dw-pad" style="background:${C.paper};padding:40px 40px 32px;">
        ${body}
      </td></tr>

      <!-- Footer -->
      <tr><td class="dw-pad" style="background:${C.mint50};border-top:1px solid ${C.hairline};border-radius:0 0 20px 20px;padding:24px 40px;">
        <p style="margin:0 0 4px;font-family:${DISPLAY};font-size:14px;line-height:20px;font-weight:700;color:${C.deep};">${esc(BRAND.legalName)}</p>
        <p style="margin:0 0 10px;font-family:${MONO};font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:${C.mint700};">${esc(BRAND.tagline)}</p>
        <p style="margin:0;font-family:${SANS};font-size:12.5px;line-height:20px;color:${C.inkSoft};">
          ${esc(CONTACT.address)}<br>
          ${esc(CONTACT.phonePrimary)} · ${esc(CONTACT.phoneSecondary)}<br>
          ${link(`mailto:${CONTACT.email}`, CONTACT.email)} · ${link(site, domain)} · ${link(CONTACT.instagramUrl, CONTACT.instagram)}
        </p>
      </td></tr>

      <tr><td align="center" style="padding:20px 24px 0;font-family:${SANS};font-size:11.5px;line-height:18px;color:${C.inkFaint};">${smallPrint}</td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── Plain text ────────────────────────────────────────────────────────────

/** Plain-text twin of an email. Pass lines; nulls are dropped. */
export function textEmail(lines: (string | null | undefined | false)[]) {
  const site = siteUrl();
  return [
    ...lines.filter((l): l is string => typeof l === "string"),
    "",
    "—",
    BRAND.legalName,
    CONTACT.address,
    `${CONTACT.phonePrimary} · ${CONTACT.email}`,
    site,
  ].join("\n");
}

export function textDetails(rows: [string, string | null | undefined][]) {
  return rows
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}
