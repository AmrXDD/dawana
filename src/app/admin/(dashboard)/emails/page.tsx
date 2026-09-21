import { PageHead } from "@/components/admin/Shell";
import EmailGallery from "@/components/admin/EmailGallery";
import { requireAdmin } from "@/lib/auth/admin";
import { getEmailActivity } from "@/lib/admin-data";
import { alertAddresses, fromAddress, inboxAddresses, isEmailConfigured } from "@/lib/email/config";
import { SAMPLES } from "@/lib/email/samples";

export const metadata = { title: "Emails" };
export const dynamic = "force-dynamic";

export default async function EmailsPage() {
  await requireAdmin("health");
  const activity = await getEmailActivity({ limit: 40 });

  const samples = SAMPLES.map((s) => {
    const email = s.render();
    return { id: s.id, group: s.group, name: s.name, when: s.when, subject: email.subject, html: email.html };
  });

  return (
    <>
      <PageHead
        title="Emails"
        description="Every email the site sends, rendered with example data. Send any of them to yourself to check it in a real inbox."
      />
      <EmailGallery
        samples={samples}
        activity={activity.rows}
        logAvailable={activity.available}
        settings={{
          configured: isEmailConfigured(),
          from: fromAddress(),
          inbox: inboxAddresses(),
          alerts: alertAddresses(),
        }}
      />
    </>
  );
}
