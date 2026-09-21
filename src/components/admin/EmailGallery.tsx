"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Monitor, Send, Smartphone } from "lucide-react";
import { Panel } from "@/components/admin/Shell";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { sendSampleEmail } from "@/lib/actions/emails";
import { cn } from "@/lib/utils";
import type { EmailLogEntry } from "@/lib/types";

interface SampleView {
  id: string;
  group: "Customer" | "Owner";
  name: string;
  when: string;
  subject: string;
  html: string;
}

const KIND: Record<string, string> = {
  "enquiry.ack": "Enquiry acknowledgement",
  "enquiry.owner": "New enquiry",
  "enquiry.reply": "Enquiry reply",
  "document.receipts": "Receipt",
  "document.contracts": "Contract",
  "document.proposals": "Proposal",
  "alert.lockout": "Account locked",
  "alert.member_added": "Team member added",
  "alert.password_reset": "Password changed",
  "alert.role_changed": "Role changed",
  "alert.access_off": "Access switched off",
  "alert.access_on": "Access switched on",
  "alert.member_removed": "Team member removed",
};

const STATUS = {
  sent: "text-signal-good bg-signal-good/12",
  failed: "text-signal-bad bg-signal-bad/12",
  skipped: "text-mint-300/60 bg-white/6",
} as const;

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuwait",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export default function EmailGallery({
  samples,
  activity,
  logAvailable,
  settings,
}: {
  samples: SampleView[];
  activity: EmailLogEntry[];
  logAvailable: boolean;
  settings: { configured: boolean; from: string; inbox: string[]; alerts: string[] };
}) {
  const [activeId, setActiveId] = useState(samples[0]?.id);
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [to, setTo] = useState(settings.inbox[0] ?? "");
  const [sending, setSending] = useState(false);
  const [height, setHeight] = useState(900);
  const frame = useRef<HTMLIFrameElement>(null);

  const active = samples.find((s) => s.id === activeId) ?? samples[0];

  function fit() {
    const doc = frame.current?.contentDocument;
    if (doc?.body) setHeight(doc.documentElement.scrollHeight + 8);
  }

  async function sendTest() {
    if (!active) return;
    setSending(true);
    const result = await sendSampleEmail(active.id, to);
    setSending(false);
    if (result.ok) toast.success(`“${active.name}” sent to ${to}.`);
    else toast.error(result.error);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Settings */}
      <Panel title="Sending" description="Set in the environment — see .env.example.">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="u-eyebrow text-mint-300/45">Status</dt>
            <dd className={cn("mt-1 text-[0.88rem]", settings.configured ? "text-signal-good" : "text-signal-warn")}>
              {settings.configured ? "Connected to Resend" : "Not set up"}
            </dd>
          </div>
          {[
            ["Sending as", settings.from],
            ["Business inbox", settings.inbox.join(", ")],
            ["Security alerts", settings.alerts.join(", ")],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="u-eyebrow text-mint-300/45">{k}</dt>
              <dd className="mt-1 break-words text-[0.88rem] text-mint-50">{v}</dd>
            </div>
          ))}
        </dl>
        {!settings.configured && (
          <p className="mt-5 rounded-tight border border-signal-warn/30 bg-signal-warn/8 px-4 py-3 text-[0.82rem] leading-relaxed text-signal-warn">
            Nothing is being sent yet. Add <code className="font-mono">RESEND_API_KEY</code> and{" "}
            <code className="font-mono">RESEND_FROM_EMAIL</code> (on a domain verified in Resend) to Vercel and redeploy.
            Enquiries are still saved in the meantime.
          </p>
        )}
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Index */}
        <Panel className="self-start">
          {(["Customer", "Owner"] as const).map((group) => (
            <div key={group} className="mb-5 last:mb-0">
              <p className="u-eyebrow mb-2 px-1 text-mint-400/70">
                {group === "Customer" ? "To customers" : "To the business"}
              </p>
              <ul className="-mx-2 flex flex-col gap-0.5">
                {samples
                  .filter((s) => s.group === group)
                  .map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(s.id)}
                        aria-current={s.id === active?.id ? "true" : undefined}
                        className={cn(
                          "w-full rounded-tight px-3 py-2.5 text-left text-[0.86rem] transition-colors duration-200",
                          s.id === active?.id ? "bg-mint/12 text-mint-50" : "text-mint-200/60 hover:bg-white/4 hover:text-mint-100",
                        )}
                      >
                        {s.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Panel>

        {/* Preview */}
        {active && (
          <Panel
            title={active.name}
            description={active.when}
            actions={
              <div className="flex gap-1 rounded-capsule bg-white/4 p-1">
                {(
                  [
                    ["desktop", Monitor, "Desktop width"],
                    ["mobile", Smartphone, "Phone width"],
                  ] as const
                ).map(([w, Icon, label]) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWidth(w)}
                    aria-label={label}
                    aria-pressed={width === w}
                    className={cn(
                      "grid size-8 place-items-center rounded-capsule transition-colors",
                      width === w ? "bg-mint/15 text-mint" : "text-mint-300/50 hover:text-mint-100",
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.7} />
                  </button>
                ))}
              </div>
            }
          >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="min-w-0 flex-1 truncate text-[0.85rem] text-mint-200/70">
                <span className="u-eyebrow mr-2 text-mint-300/45">Subject</span>
                {active.subject}
              </p>
              <div className="flex gap-2">
                <Input
                  type="email"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  aria-label="Send the test to"
                  placeholder="you@dawa-na.com"
                  className="w-56"
                />
                <Button size="sm" variant="mint" onClick={sendTest} loading={sending} disabled={!settings.configured || !to}>
                  <Send className="size-3.5" aria-hidden="true" />
                  Send test
                </Button>
              </div>
            </div>

            <div className="u-scroll-slim overflow-x-auto rounded-tight bg-[#f5f2ed]">
              <iframe
                key={active.id}
                ref={frame}
                title={`${active.name} preview`}
                srcDoc={active.html}
                sandbox="allow-same-origin allow-popups"
                onLoad={fit}
                className="mx-auto block border-0 transition-[width] duration-300"
                style={{ width: width === "desktop" ? 680 : 375, height, maxWidth: "none" }}
              />
            </div>
          </Panel>
        )}
      </div>

      {/* History */}
      <Panel title="Recent sends" description="The last 40 emails the site sent or tried to send.">
        {!logAvailable ? (
          <p className="py-6 text-center text-[0.85rem] text-mint-200/50">
            Run <code className="font-mono text-mint">supabase/migrations/0003_email_log.sql</code> to keep a send history.
          </p>
        ) : activity.length === 0 ? (
          <p className="py-6 text-center text-[0.85rem] text-mint-200/45">Nothing sent yet.</p>
        ) : (
          <div className="u-scroll-slim overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-[0.82rem]">
              <thead>
                <tr className="u-eyebrow text-mint-300/45">
                  <th className="pb-3 pr-4 font-medium">When</th>
                  <th className="pb-3 pr-4 font-medium">Email</th>
                  <th className="pb-3 pr-4 font-medium">To</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--color-night-line)]">
                {activity.map((a) => (
                  <tr key={a.id} className="align-top">
                    <td className="whitespace-nowrap py-3 pr-4 font-mono text-[0.72rem] text-mint-300/50">{time(a.created_at)}</td>
                    <td className="py-3 pr-4">
                      <span className="block text-mint-50">{KIND[a.kind] ?? a.kind.replace(/^test\./, "Test: ")}</span>
                      <span className="mt-0.5 block max-w-md truncate text-[0.75rem] text-mint-300/45">{a.subject}</span>
                    </td>
                    <td className="max-w-[14rem] truncate py-3 pr-4 text-mint-200/70">{a.to_email}</td>
                    <td className="py-3">
                      <span
                        title={a.error ?? undefined}
                        className={cn(
                          "rounded-capsule px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.14em]",
                          STATUS[a.status],
                        )}
                      >
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
