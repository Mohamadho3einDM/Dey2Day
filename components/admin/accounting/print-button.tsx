"use client";

export function PrintButton({ label = "چاپ فاکتور" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-ghost btn-sm">
      {label}
    </button>
  );
}
