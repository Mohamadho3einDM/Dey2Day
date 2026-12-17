import { connection } from "next/server";
import { JournalForm } from "@/components/admin/journal-form";
import { requirePage } from "@/lib/admin-access";

export default async function NewJournalPage() {
  await connection();
  await requirePage("journal");
  return <JournalForm />;
}