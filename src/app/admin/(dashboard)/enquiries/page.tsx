import { PageHead } from "@/components/admin/Shell";
import EnquiriesInbox from "@/components/admin/EnquiriesInbox";
import { requireAdmin } from "@/lib/auth/admin";
import { getEmailActivity, getMessages } from "@/lib/admin-data";
import { isEmailConfigured } from "@/lib/email/config";

export const metadata = { title: "Enquiries" };
export const dynamic = "force-dynamic";

export default async function EnquiriesPage() {
  await requireAdmin();
  const messages = await getMessages(200);
  const activity = await getEmailActivity({
    relatedType: "contact_message",
    relatedIds: messages.rows.map((m) => m.id),
    limit: 1000,
  });

  return (
    <>
      <PageHead
        title="Enquiries"
        description="Messages from the website form. Reply here and the customer gets a branded email; the business inbox gets a copy."
      />
      <EnquiriesInbox
        initialMessages={messages.rows}
        activity={activity.rows}
        logAvailable={activity.available}
        configured={messages.configured}
        emailConfigured={isEmailConfigured()}
      />
    </>
  );
}
