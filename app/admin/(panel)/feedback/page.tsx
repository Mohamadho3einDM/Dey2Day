import { FeedbackManager } from "@/components/admin/feedback-manager";
import { requireOwnerPage } from "@/lib/admin-access";
import { listFeedback } from "@/lib/feedback";

export const dynamic = "force-dynamic";

export default async function FeedbackPage() {
  await requireOwnerPage();
  const messages = await listFeedback(500);
  return <FeedbackManager initial={messages} />;
}
