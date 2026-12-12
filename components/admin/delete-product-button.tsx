"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface DeleteProductButtonProps {
  productId: string;
  title: string;
  redirectTo?: string;
  compact?: boolean;
  /** A deleted product shows a restore button instead. */
  deleted?: boolean;
}

export function DeleteProductButton({
  productId,
  title,
  redirectTo,
  compact = false,
  deleted = false,
}: DeleteProductButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    const confirmed = deleted
      ? true
      : window.confirm(
          `«${title}» از سایت حذف شود؟ سابقه و فاکتورهای قبلی باقی می‌مانند و می‌توانید بعداً بازگردانید.`,
        );
    if (!confirmed) return;

    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: deleted ? "PATCH" : "DELETE",
        ...(deleted
          ? {
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ statusOnly: true, isDeleted: false }),
            }
          : {}),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "حذف ناموفق بود.");
        return;
      }
      if (redirectTo) {
        router.replace(redirectTo);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className={
          compact
            ? "grid h-8 w-8 place-items-center rounded-lg text-red-700/70 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
            : "btn btn-danger btn-sm w-full"
        }
        aria-label={deleted ? `بازگردانی ${title}` : `حذف ${title}`}
        title={deleted ? "بازگردانی محصول" : "حذف محصول"}
      >
        {deleted ? (
          compact ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
          ) : (
            busy ? "در حال بازگردانی…" : "بازگردانی محصول"
          )
        ) : compact ? (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16" />
            <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
          </svg>
        ) : (
          busy ? "در حال حذف…" : "حذف این محصول"
        )}
      </button>
      {error && <p className="text-[0.68rem] text-red-700">{error}</p>}
    </div>
  );
}
