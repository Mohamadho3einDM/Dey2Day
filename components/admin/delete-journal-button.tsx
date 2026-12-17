"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteJournalButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`«${title}» حذف شود؟`)) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/journal/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      alert("حذف ناموفق بود.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={deleting}
      className="text-xs text-red-700/70 transition hover:text-red-700 disabled:opacity-50"
    >
      {deleting ? "در حال حذف…" : "حذف"}
    </button>
  );
}