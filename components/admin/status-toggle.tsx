"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface StatusToggleProps {
  productId: string;
  isArchived: boolean;
}

export function StatusToggle({ productId, isArchived }: StatusToggleProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ statusOnly: true, isArchived: !isArchived }),
      });
      if (response.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={!isArchived}
        aria-label={isArchived ? "فعال‌کردن محصول" : "آرشیوکردن محصول"}
        onClick={toggle}
        disabled={busy}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50 ${
          isArchived ? "bg-plum/20" : "bg-goose"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-300 ${
            isArchived ? "start-0.5" : "start-[22px]"
          }`}
        />
      </button>
      <span className={`text-[0.72rem] font-medium ${isArchived ? "text-plum/60" : "text-goose"}`}>
        {isArchived ? "آرشیوی" : "فعال"}
      </span>
    </div>
  );
}
