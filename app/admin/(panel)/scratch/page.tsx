import { ScratchPad } from "@/components/admin/scratch-pad";
import { requireOwnerPage } from "@/lib/admin-access";
import { listScratchNotes } from "@/lib/scratch";

export const dynamic = "force-dynamic";

/** «چک‌نویس»: quick day notes for managers. Owner role only. */
export default async function ScratchPage() {
  await requireOwnerPage();
  const notes = await listScratchNotes(500);
  return <ScratchPad initial={notes} />;
}
