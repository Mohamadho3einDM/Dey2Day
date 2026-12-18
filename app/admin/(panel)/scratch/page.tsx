import { ScratchPad } from "@/components/admin/scratch-pad";
import { requirePage } from "@/lib/admin-access";
import { listScratchNotes } from "@/lib/scratch";

export const dynamic = "force-dynamic";

/** «چک‌نویس»: quick day notes, private to each signed-in user. */
export default async function ScratchPage() {
  const session = await requirePage();
  const ownerKey = session.userId ? `u:${session.userId}` : `p:${session.name}`;
  const notes = await listScratchNotes(ownerKey, 500);
  return <ScratchPad initial={notes} />;
}
