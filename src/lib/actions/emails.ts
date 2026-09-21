"use server";

import { ActionError, assertAdmin, run } from "@/lib/auth/admin";
import { alertAddresses, fromAddress, inboxAddresses, isEmailConfigured } from "@/lib/email/config";
import { SAMPLES } from "@/lib/email/samples";
import { sendEmail } from "@/lib/email/send";
import { testEmail } from "@/lib/email/templates";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/**
 * Sends one of the gallery emails to an address of your choosing, so the
 * design can be checked in a real inbox. The "Delivery check" sample uses
 * live settings and the sender's own name.
 */
export async function sendSampleEmail(sampleId: string, to: string) {
  return run(async () => {
    const admin = await assertAdmin("health");
    if (!isEmailConfigured()) {
      throw new ActionError("Email isn't set up yet — add RESEND_API_KEY and RESEND_FROM_EMAIL.");
    }
    const address = to.trim();
    if (!EMAIL.test(address)) throw new ActionError("Enter one email address to send the test to.");

    const sample = SAMPLES.find((s) => s.id === sampleId);
    if (!sample) throw new ActionError("Unknown email.");

    const who = admin.fullName || admin.username;
    const email =
      sample.id === "test"
        ? testEmail({ sentBy: who, from: fromAddress(), inbox: inboxAddresses(), alerts: alertAddresses() })
        : sample.render();

    const result = await sendEmail({
      kind: `test.${sample.id}`,
      to: address,
      email: sample.id === "test" ? email : { ...email, subject: `[Test] ${email.subject}` },
      createdBy: admin.id,
    });

    if (result.status === "failed") throw new ActionError(`It didn't go: ${result.error}`);
    if (result.status === "skipped") throw new ActionError(result.reason);
  });
}
