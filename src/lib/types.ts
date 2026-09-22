export type DocStatus = "draft" | "sent" | "signed" | "paid" | "void" | "expired";

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  therapeutic_area: string | null;
  accent: string | null;
  cover_url: string | null;
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  /** Admin only: products linked to this collection. */
  product_count?: number;
}

/** A therapeutic area (Diabetes, Oral Care, …). Every product sits in one. */
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  position: number;
  /** Suppliers that support it (partner logo ids). Null until migration 0005. */
  partner_slugs?: string[] | null;
  created_at: string;
  updated_at: string;
  /** Admin only: products in this category, and how many of them are live. */
  product_count?: number;
  published_count?: number;
}

export interface Product {
  id: string;
  /** Page address: /products/<slug>. Set once when the product is created. */
  slug: string;
  sku: string;
  name: string;
  generic_name: string | null;
  strength: string | null;
  form: string | null;
  pack_size: string | null;
  description: string | null;
  therapeutic_area: string | null;
  /** Null until migration 0004 has run, or when the category was deleted. */
  category_id?: string | null;
  manufacturer: string | null;
  country_of_origin: string | null;
  registration_no: string | null;
  price: number | null;
  currency: string;
  stock: number;
  image_url: string | null;
  is_published: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  /** Every collection the product sits in (attached by the data layer). */
  collections?: Pick<Collection, "id" | "name" | "slug">[];
  /** The product's category (attached by the data layer). */
  category?: Pick<Category, "id" | "name" | "slug"> | null;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  /** Percentage, 0–100. Applied per line before tax. */
  discount: number;
}

export interface Party {
  name: string;
  contact: string;
  address: string;
  email?: string;
}

export interface Receipt {
  id: string;
  ref: string;
  seq: number;
  payment_date: string;
  from_party: Party;
  bill_to: Party;
  items: LineItem[];
  payment_method: "Cash" | "Credit Card" | "Bank Transfer" | "Cheque";
  currency: string;
  tax_rate: number;
  notes: string | null;
  authorized_by: string;
  status: DocStatus;
  created_at: string;
  updated_at: string;
}

export interface ContractClause {
  id: string;
  heading: string;
  body: string;
}

export interface Contract {
  id: string;
  ref: string;
  seq: number;
  title: string;
  counterparty: Party;
  effective_date: string;
  end_date: string | null;
  jurisdiction: string;
  value: number | null;
  currency: string;
  clauses: ContractClause[];
  signatory_name: string;
  signatory_title: string;
  status: DocStatus;
  created_at: string;
  updated_at: string;
}

export interface ProposalSection {
  id: string;
  heading: string;
  body: string;
}

export interface ProposalDeliverable {
  id: string;
  name: string;
  detail: string;
  amount: number;
}

export interface Proposal {
  id: string;
  ref: string;
  seq: number;
  title: string;
  client: Party;
  prepared_by: string;
  valid_until: string;
  summary: string;
  sections: ProposalSection[];
  deliverables: ProposalDeliverable[];
  currency: string;
  tax_rate: number;
  status: DocStatus;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  organisation: string | null;
  subject: string | null;
  message: string;
  handled: boolean;
  created_at: string;
}

/** Shape returned by /api/health — drives the Site Health dashboard. */
export interface HealthCheck {
  id: string;
  label: string;
  status: "ok" | "degraded" | "down" | "unconfigured";
  latency_ms: number | null;
  detail: string;
}

export interface HealthReport {
  checked_at: string;
  overall: "ok" | "degraded" | "down";
  checks: HealthCheck[];
  meta: {
    environment: string;
    region: string | null;
    commit: string | null;
    node: string;
  };
}

/** A control-room login, as the team screen sees it (never the hash). */
export interface AdminAccount {
  id: string;
  username: string;
  full_name: string | null;
  role: "developer" | "admin" | "editor";
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  locked_until: string | null;
}

/** One row of email_log — every email the site sent or tried to send. */
export interface EmailLogEntry {
  id: string;
  kind: string;
  to_email: string;
  subject: string;
  status: "sent" | "failed" | "skipped";
  error: string | null;
  related_type: string | null;
  related_id: string | null;
  body: string | null;
  created_at: string;
  author: { username: string; full_name: string | null } | null;
}
