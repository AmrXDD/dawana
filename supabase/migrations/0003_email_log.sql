-- =============================================================
-- 0003 — Email log
--
-- Every email the site sends (or fails to send) through Resend is recorded
-- here: enquiry acknowledgements, owner notifications, replies written in
-- the control room, documents sent to customers and security alerts.
--
-- Safe to run more than once. The app keeps working before this runs —
-- logging is best-effort and a missing table never blocks a send.
-- =============================================================

create table if not exists public.email_log (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null,              -- e.g. enquiry.ack, enquiry.reply, document.receipts, alert.lockout
  to_email      text not null,
  subject       text not null,
  status        text not null check (status in ('sent','failed','skipped')),
  provider_id   text,                       -- Resend's email id
  error         text,
  related_type  text,                       -- contact_message | receipts | contracts | proposals | admin_account
  related_id    text,
  body          text,                       -- plain-text copy for replies, so the thread shows in the admin
  created_by    uuid references public.admin_accounts(id) on delete set null,
  created_at    timestamptz not null default now()
);

create index if not exists email_log_created_idx on public.email_log (created_at desc);
create index if not exists email_log_related_idx on public.email_log (related_type, related_id, created_at);
create index if not exists email_log_recipient_idx on public.email_log (kind, lower(to_email), created_at desc);

-- Server-only, like every other private table.
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;
grant all on public.email_log to service_role;

-- Check with:  select kind, to_email, status, created_at from public.email_log order by created_at desc limit 20;
