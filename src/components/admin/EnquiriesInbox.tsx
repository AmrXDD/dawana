"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, CheckCircle2, CircleDot, Mail, MailWarning, RotateCcw, Send } from "lucide-react";
import { Panel } from "@/components/admin/Shell";
import Button from "@/components/ui/Button";
import { TextAreaField } from "@/components/ui/Field";
import { replyToEnquiry, setEnquiryHandled } from "@/lib/actions/enquiries";
import { cn, formatDate } from "@/lib/utils";
import type { ContactMessage, EmailLogEntry } from "@/lib/types";

type Filter = "open" | "handled" | "all";

const KIND_LABEL: Record<string, string> = {
  "enquiry.ack": "Acknowledgement sent to customer",
  "enquiry.owner": "Business inbox notified",
  "enquiry.reply": "Reply",
};

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuwait",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export default function EnquiriesInbox({
  initialMessages,
  activity: initialActivity,
  logAvailable,
  configured,
  emailConfigured,
}: {
  initialMessages: ContactMessage[];
  activity: EmailLogEntry[];
  logAvailable: boolean;
  configured: boolean;
  emailConfigured: boolean;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [activity, setActivity] = useState(initialActivity);
  const [filter, setFilter] = useState<Filter>("open");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialMessages.find((m) => !m.handled)?.id ?? initialMessages[0]?.id ?? null,
  );
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [toggling, setToggling] = useState(false);

  const counts = useMemo(
    () => ({
      open: messages.filter((m) => !m.handled).length,
      handled: messages.filter((m) => m.handled).length,
      all: messages.length,
    }),
    [messages],
  );

  const visible = messages.filter((m) =>
    filter === "all" ? true : filter === "open" ? !m.handled : m.handled,
  );
  const selected = messages.find((m) => m.id === selectedId) ?? null;
  const thread = activity
    .filter((a) => a.related_id === selected?.id)
    .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));

  function select(id: string) {
    setSelectedId(id);
    setReply("");
    // On phones the detail sits under the list — bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() =>
        document.getElementById("enquiry-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }

  async function send() {
    if (!selected) return;
    setSending(true);
    try {
      const result = await replyToEnquiry(selected.id, reply);
      if (!result.ok) throw new Error(result.error);
      setMessages((prev) => prev.map((m) => (m.id === selected.id ? { ...m, handled: true } : m)));
      setActivity((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          kind: "enquiry.reply",
          to_email: selected.email,
          subject: "",
          status: "sent",
          error: null,
          related_type: "contact_message",
          related_id: selected.id,
          body: reply.trim(),
          created_at: result.data.sentAt,
          author: { username: result.data.by, full_name: null },
        },
      ]);
      setReply("");
      toast.success(`Reply sent to ${selected.email}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the reply.");
    } finally {
      setSending(false);
    }
  }

  async function toggleHandled() {
    if (!selected) return;
    setToggling(true);
    const next = !selected.handled;
    const result = await setEnquiryHandled(selected.id, next);
    setToggling(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setMessages((prev) => prev.map((m) => (m.id === selected.id ? { ...m, handled: next } : m)));
    toast.success(next ? "Marked as handled." : "Moved back to open.");
  }

  if (!configured) {
    return (
      <Panel>
        <p className="py-10 text-center text-[0.9rem] text-mint-200/50">
          Connect Supabase to receive enquiries.
        </p>
      </Panel>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {!emailConfigured && (
        <p className="rounded-tight border border-signal-warn/30 bg-signal-warn/8 px-4 py-3 text-[0.82rem] leading-relaxed text-signal-warn">
          Email isn&apos;t set up yet, so replies can&apos;t be sent from here and customers aren&apos;t
          getting acknowledgements. Add <code className="font-mono">RESEND_API_KEY</code> and{" "}
          <code className="font-mono">RESEND_FROM_EMAIL</code> in the environment.
        </p>
      )}
      {!logAvailable && emailConfigured && (
        <p className="rounded-tight border border-[color:var(--color-night-line)] bg-white/3 px-4 py-3 text-[0.82rem] leading-relaxed text-mint-200/60">
          Run <code className="font-mono text-mint">supabase/migrations/0003_email_log.sql</code> to keep a
          history of acknowledgements and replies under each enquiry.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* List */}
        <Panel className="self-start">
          <div role="tablist" aria-label="Filter enquiries" className="mb-4 flex gap-1 rounded-capsule bg-white/4 p-1">
            {(["open", "handled", "all"] as Filter[]).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "flex-1 rounded-capsule px-3 py-1.5 text-[0.78rem] capitalize transition-colors duration-200",
                  filter === f ? "bg-mint/15 text-mint-50" : "text-mint-200/55 hover:text-mint-100",
                )}
              >
                {f} <span className="font-mono text-[0.7rem] text-mint-300/50">{counts[f]}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="py-10 text-center">
              <Mail className="mx-auto size-6 text-mint-300/35" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-[0.85rem] text-mint-200/45">
                {filter === "open" ? "Nothing waiting. Inbox zero." : "No enquiries here."}
              </p>
            </div>
          ) : (
            <ul className="-mx-2 flex flex-col gap-0.5">
              {visible.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => select(m.id)}
                    aria-current={m.id === selectedId ? "true" : undefined}
                    className={cn(
                      "w-full rounded-tight px-3 py-3 text-left transition-colors duration-200",
                      m.id === selectedId ? "bg-mint/12" : "hover:bg-white/4",
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        {!m.handled && <span aria-label="Open" className="size-1.5 shrink-0 rounded-full bg-mint" />}
                        <span className="truncate text-[0.88rem] text-mint-50">{m.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[0.66rem] text-mint-300/40">
                        {formatDate(m.created_at, "short")}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[0.76rem] text-mint-300/55">
                      {m.subject || "General enquiry"}
                    </span>
                    <span className="mt-1 line-clamp-1 block text-[0.78rem] text-mint-200/40">{m.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Detail */}
        <div id="enquiry-detail" className="min-w-0 scroll-mt-20">
          {!selected ? (
            <Panel>
              <p className="py-16 text-center text-[0.88rem] text-mint-200/45">Pick an enquiry to read it.</p>
            </Panel>
          ) : (
            <Panel
              title={selected.subject || "General enquiry"}
              description={`Received ${time(selected.created_at)} · Kuwait time`}
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={toggleHandled}
                  loading={toggling}
                  className="border-[color:var(--color-night-line)] text-mint-100 hover:bg-white/6"
                >
                  {selected.handled ? (
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Check className="size-3.5" aria-hidden="true" />
                  )}
                  {selected.handled ? "Reopen" : "Mark handled"}
                </Button>
              }
            >
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
                {[
                  ["From", selected.name],
                  ["Email", selected.email],
                  ["Organisation", selected.organisation || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="u-eyebrow text-mint-300/45">{k}</dt>
                    <dd className="mt-1 truncate text-[0.88rem] text-mint-50">
                      {k === "Email" ? (
                        <a href={`mailto:${v}`} className="text-mint underline-offset-4 hover:underline">
                          {v}
                        </a>
                      ) : (
                        v
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 whitespace-pre-wrap rounded-tight border-l-2 border-mint bg-white/3 px-5 py-4 text-[0.9rem] leading-relaxed text-mint-100">
                {selected.message}
              </div>

              {/* Email trail */}
              {thread.length > 0 && (
                <ol className="mt-7 flex flex-col gap-3 border-t border-[color:var(--color-night-line)] pt-6">
                  {thread.map((a) => {
                    const failed = a.status !== "sent";
                    const Icon = failed ? MailWarning : a.kind === "enquiry.reply" ? Send : CheckCircle2;
                    return (
                      <li key={a.id} className="flex gap-3">
                        <Icon
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            failed ? "text-signal-warn" : a.kind === "enquiry.reply" ? "text-mint" : "text-mint-300/50",
                          )}
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[0.8rem] text-mint-200/70">
                            {KIND_LABEL[a.kind] ?? a.kind}
                            {a.kind === "enquiry.reply" && a.author && (
                              <> by {a.author.full_name || a.author.username}</>
                            )}
                            {failed && <> — {a.status}{a.error ? `: ${a.error}` : ""}</>}
                            <span className="ml-2 font-mono text-[0.66rem] text-mint-300/40">{time(a.created_at)}</span>
                          </p>
                          {a.body && (
                            <p className="mt-2 whitespace-pre-wrap rounded-tight bg-mint/8 px-4 py-3 text-[0.85rem] leading-relaxed text-mint-50">
                              {a.body}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* Composer */}
              <div className="mt-7 border-t border-[color:var(--color-night-line)] pt-6">
                <TextAreaField
                  label={`Reply to ${selected.name.split(" ")[0]}`}
                  hint="Sent as a Dawana-branded email with your name as the signature. Their original message is quoted underneath."
                  rows={7}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Dear ${selected.name.split(" ")[0]},\n\nThank you for getting in touch…`}
                />
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    variant="mint"
                    onClick={send}
                    loading={sending}
                    disabled={!emailConfigured || reply.trim().length < 2}
                  >
                    <Send className="size-4" aria-hidden="true" />
                    Send reply
                  </Button>
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject || "Your enquiry to Dawana"}`)}`}
                    className="inline-flex items-center gap-1.5 text-[0.8rem] text-mint-200/60 transition-colors hover:text-mint"
                  >
                    <CircleDot className="size-3.5" aria-hidden="true" />
                    Or answer from your mail app
                  </a>
                </div>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
