"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const logout = async () => {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
    setBusy(false);
  };

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className={`inline-flex items-center gap-2 rounded-2xl text-[0.82rem] font-medium text-ink-soft transition hover:bg-white hover:text-plum disabled:opacity-50 ${
        compact ? "px-2.5 py-2" : "w-full px-3.5 py-2.5"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-plum/60">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
      </svg>
      <span className={compact ? "hidden sm:inline" : ""}>
        {busy ? "در حال خروج…" : "خروج از حساب"}
      </span>
    </button>
  );
}
