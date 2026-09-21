import "server-only";
import { BRAND, CONTACT, SIGNATORY } from "@/lib/brand";
import { alertAddresses, fromAddress, inboxAddresses } from "@/lib/email/config";
import { DEFAULT_CLAUSES, DEFAULT_SECTIONS } from "@/lib/docs";
import {
  contractEmail,
  enquiryAck,
  enquiryOwner,
  enquiryReply,
  ownerAlert,
  proposalEmail,
  receiptEmail,
  testEmail,
  type EnquiryData,
  type Rendered,
} from "@/lib/email/templates";
import type { Contract, Party, Proposal, Receipt } from "@/lib/types";

/**
 * Example data for the email gallery in the control room. Obviously fictional
 * names, so a test send can never be mistaken for a real customer.
 */

const now = new Date().toISOString();

const customer: Party = {
  name: "Sara Example",
  contact: "+965 5000 0000",
  address: "Salmiya, Kuwait",
  email: "sara@example.com",
};

const enquiry: EnquiryData = {
  id: "3f2a9c1e-0000-4000-8000-000000000000",
  name: "Sara Example",
  email: "sara@example.com",
  organisation: "Example Pharmacy Group",
  subject: "Distribution partnership",
  message:
    "Hello,\n\nWe run six pharmacies across Hawalli and Salmiya and would like to discuss stocking your mom & baby range. Could you share availability and trade terms?\n\nThank you,\nSara",
  created_at: now,
};

const productEnquiry: EnquiryData = {
  ...enquiry,
  subject: "Product enquiry — Example Omega-3 Softgels 1000 mg (DW-0001)",
  message: "We'd need around 400 packs a month, delivered to our Salmiya warehouse.",
  product: {
    name: "Example Omega-3 Softgels",
    slug: "example-omega-3",
    sku: "DW-0001",
    strength: "1000 mg",
    form: "Softgel",
    pack_size: "60 capsules",
    manufacturer: "Example Laboratories",
  },
};

const sender = { name: SIGNATORY.name, title: SIGNATORY.title };

const receipt: Receipt = {
  id: "sample",
  ref: `DW-RCP-${new Date().getFullYear()}-0042`,
  seq: 42,
  payment_date: now.slice(0, 10),
  from_party: { name: BRAND.legalName, contact: CONTACT.phonePrimary, address: CONTACT.address, email: CONTACT.email },
  bill_to: customer,
  items: [
    { id: "1", description: "Omega-3 Softgels 1000 mg — carton of 24", quantity: 10, unit_price: 86.4, discount: 5 },
    { id: "2", description: "Cold-chain delivery, Salmiya", quantity: 1, unit_price: 12.5, discount: 0 },
  ],
  payment_method: "Bank Transfer",
  currency: "KWD",
  tax_rate: 0,
  notes: "Paid in full against invoice INV-0042.",
  authorized_by: SIGNATORY.name,
  status: "sent",
  created_at: now,
  updated_at: now,
};

const contract: Contract = {
  id: "sample",
  ref: `DW-CTR-${new Date().getFullYear()}-0007`,
  seq: 7,
  title: "Distribution Agreement",
  counterparty: { ...customer, name: "Example Laboratories Ltd." },
  effective_date: now.slice(0, 10),
  end_date: null,
  jurisdiction: "State of Kuwait",
  value: 125000,
  currency: "KWD",
  clauses: DEFAULT_CLAUSES.slice(0, 4),
  signatory_name: SIGNATORY.name,
  signatory_title: SIGNATORY.title,
  status: "sent",
  created_at: now,
  updated_at: now,
};

const proposal: Proposal = {
  id: "sample",
  ref: `DW-PRP-${new Date().getFullYear()}-0015`,
  seq: 15,
  title: "Market entry for the Example oral-care range",
  client: { ...customer, name: "Example Laboratories Ltd." },
  prepared_by: SIGNATORY.name,
  valid_until: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  summary:
    "A twelve-month plan to register, launch and grow the Example oral-care range across Kuwait's private pharmacies and co-operatives.",
  sections: DEFAULT_SECTIONS.slice(0, 2),
  deliverables: [
    { id: "1", name: "Registration", detail: "Ministry of Health dossier and submission for 4 SKUs", amount: 3200 },
    { id: "2", name: "Launch", detail: "Promoters and merchandising across 40 outlets, 3 months", amount: 9600 },
  ],
  currency: "KWD",
  tax_rate: 0,
  status: "sent",
  created_at: now,
  updated_at: now,
};

export interface Sample {
  id: string;
  group: "Customer" | "Owner";
  name: string;
  when: string;
  render: () => Rendered;
}

export const SAMPLES: Sample[] = [
  {
    id: "enquiry-ack",
    group: "Customer",
    name: "Enquiry received",
    when: "Someone sends the contact form.",
    render: () => enquiryAck(enquiry),
  },
  {
    id: "enquiry-ack-product",
    group: "Customer",
    name: "Product enquiry received",
    when: "Someone enquires from a product page.",
    render: () => enquiryAck(productEnquiry),
  },
  {
    id: "enquiry-reply",
    group: "Customer",
    name: "Reply to an enquiry",
    when: "You answer an enquiry from the Enquiries screen.",
    render: () =>
      enquiryReply({
        enquiry,
        sender,
        reply:
          "Dear Sara,\n\nThank you for reaching out. The full mom & baby range is in stock and we can supply all six branches from next week.\n\nI've asked our sales desk to send trade terms today. Would Thursday suit for a short call?\n\nKind regards,",
      }),
  },
  {
    id: "receipt",
    group: "Customer",
    name: "Receipt",
    when: "You email a receipt from the receipt generator.",
    render: () => receiptEmail(receipt, { sender, attached: true, note: "Thank you for the prompt payment." }),
  },
  {
    id: "contract",
    group: "Customer",
    name: "Agreement for review",
    when: "You email a contract from the contract generator.",
    render: () => contractEmail(contract, { sender, attached: true }),
  },
  {
    id: "proposal",
    group: "Customer",
    name: "Proposal",
    when: "You email a proposal from the proposal generator.",
    render: () =>
      proposalEmail(proposal, {
        sender,
        attached: false,
        note: "Following our meeting on Sunday — as promised, the plan and costs.",
      }),
  },
  {
    id: "enquiry-owner",
    group: "Owner",
    name: "New enquiry",
    when: "The contact form is sent. Goes to the business inbox.",
    render: () => enquiryOwner(enquiry),
  },
  {
    id: "enquiry-owner-product",
    group: "Owner",
    name: "New product enquiry",
    when: "Someone enquires from a product page.",
    render: () => enquiryOwner(productEnquiry),
  },
  {
    id: "alert-lockout",
    group: "Owner",
    name: "Account locked",
    when: "Five wrong passwords in a row on one account.",
    render: () =>
      ownerAlert({
        kind: "lockout",
        subject: "Sara Example (sara.e)",
        note: "5 wrong passwords in a row. Sign-in for this account is paused for 15 minutes.",
        rows: [["From IP", "203.0.113.24"], ["Location", "Kuwait City, KW"]],
      }),
  },
  {
    id: "alert-member-added",
    group: "Owner",
    name: "Team member added",
    when: "Someone is added in Team access.",
    render: () =>
      ownerAlert({ kind: "member_added", subject: "Sara Example (sara.e)", actor: SIGNATORY.name, rows: [["Role", "Editor"]] }),
  },
  {
    id: "alert-password",
    group: "Owner",
    name: "Password changed",
    when: "A password is reset in Team access.",
    render: () =>
      ownerAlert({
        kind: "password_reset",
        subject: "Sara Example (sara.e)",
        actor: SIGNATORY.name,
        note: "Every existing session for this account was signed out.",
      }),
  },
  {
    id: "alert-role",
    group: "Owner",
    name: "Role changed",
    when: "Someone's role is changed. Similar alerts go out when access is switched off or on, or someone is removed.",
    render: () =>
      ownerAlert({
        kind: "role_changed",
        subject: "Sara Example (sara.e)",
        actor: SIGNATORY.name,
        rows: [["Was", "Editor"], ["Now", "Administrator"]],
      }),
  },
  {
    id: "test",
    group: "Owner",
    name: "Delivery check",
    when: "You press Send test on this screen.",
    render: () =>
      testEmail({ sentBy: SIGNATORY.name, from: fromAddress(), inbox: inboxAddresses(), alerts: alertAddresses() }),
  },
];
