import { connection } from "next/server";
import { notFound } from "next/navigation";
import { JournalForm } from "@/components/admin/journal-form";
import { requirePage } from "@/lib/admin-access";
import { getJournalPostById } from "@/lib/journal";

interface EditJournalPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditJournalPage({ params }: EditJournalPageProps) {
  await connection();
  await requirePage("journal");
  const { id } = await params;
  const post = await getJournalPostById(id);
  if (!post) notFound();
  return <JournalForm post={post} />;
}