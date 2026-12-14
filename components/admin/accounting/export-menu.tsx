"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ExportColumn } from "@/lib/accounting/export-columns";

interface ExportMenuProps<T> {
  /** Persian title shown at the top of the PDF, e.g. «فهرست هزینه‌ها». */
  title: string;
  /** File name without extension, e.g. «expenses». */
  fileBase: string;
  /** Which permission the server must check for the PDF, e.g. «expenses». */
  kind: "expenses" | "invoices" | "cards";
  columns: ExportColumn<T>[];
  rows: T[];
  /** Builds the display-text rows for the PDF from each data row. */
  toTextRow: (row: T, columns: ExportColumn<T>[]) => Record<string, string>;
  /** Builds the Excel rows; numbers stay numbers. */
  toRawRow: (row: T, columns: ExportColumn<T>[]) => Record<string, string | number>;
  disabled?: boolean;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * «خروجی اکسل» و «خروجی PDF» with a column picker.
 * The user chooses which columns appear; all columns are on by default.
 */
export function ExportMenu<T>(props: ExportMenuProps<T>) {
  const { title, fileBase, kind, columns, rows, toTextRow, toRawRow, disabled } = props;
  const [open, setOpen] = useState(false);
  // Drawn in a portal on <body> (top layer, never clipped by a table) and
  // positioned fixed next to the button; flips upward when no room below.
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);
  const [picked, setPicked] = useState<string[]>(() => columns.map((c) => c.key));
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useLayoutEffect(() => {
    if (!open || !boxRef.current) return;
    const place = () => {
      const rect = boxRef.current!.getBoundingClientRect();
      const panelH = panelRef.current?.offsetHeight ?? 520;
      const panelW = panelRef.current?.offsetWidth ?? 304;
      const spaceBelow = window.innerHeight - rect.bottom;
      let top = spaceBelow >= panelH + 16 ? rect.bottom + 8 : rect.top - panelH - 8;
      top = Math.max(8, Math.min(top, window.innerHeight - panelH - 8));
      const left = Math.max(
        8,
        Math.min(rect.right - panelW, window.innerWidth - panelW - 8),
      );
      setPanelPos({ top, left });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        boxRef.current &&
        panelRef.current &&
        !boxRef.current.contains(target) &&
        !panelRef.current.contains(target)
      )
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (key: string) =>
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const chosen = () => columns.filter((c) => picked.includes(c.key));

  const stamp = () => new Date().toISOString().slice(0, 10);

  const exportExcel = async () => {
    setError(null);
    const cols = chosen();
    if (!cols.length) {
      setError("حداقل یک ستون انتخاب کنید.");
      return;
    }
    const { buildExcel } = await import("@/lib/accounting/export-excel");
    const blob = new Blob(
      [new Uint8Array(buildExcel({ columns: cols as never, rows: rows.map((r) => toRawRow(r, cols)) }))],
      { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
    );
    download(blob, `${fileBase}-${stamp()}.xlsx`);
    setOpen(false);
  };

  const exportPdf = async () => {
    setError(null);
    const cols = chosen();
    if (!cols.length) {
      setError("حداقل یک ستون انتخاب کنید.");
      return;
    }
    try {
      // The PDF is built on the server (it needs the font file); the browser
      // only sends the rows and columns it shows.
      const response = await fetch("/api/admin/accounting/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          columns: cols.map((c) => ({ key: c.key, label: c.label, width: c.width })),
          rows: rows.map((r) => toTextRow(r, cols)),
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "ساخت PDF ناموفق بود. دوباره تلاش کنید.");
        return;
      }
      download(await response.blob(), `${fileBase}-${stamp()}.pdf`);
      setOpen(false);
    } catch (cause) {
      console.error("PDF export failed", cause);
      setError("ساخت PDF ناموفق بود. دوباره تلاش کنید.");
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={disabled || rows.length === 0}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        خروجی اکسل / PDF
      </button>

      {open &&
        panelPos &&
        createPortal(
        <div
          ref={panelRef}
          id={panelId}
          style={{
            position: "fixed",
            top: panelPos.top,
            left: panelPos.left,
            zIndex: 9999,
          }}
          className="w-[19rem] rounded-2xl border border-plum/15 bg-white p-4 shadow-card"
        >
          <p className="text-[0.8rem] font-semibold text-plum-deep">انتخاب ستون‌های خروجی</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="rounded-full border border-plum/20 px-3 py-1 text-[0.7rem] text-plum hover:bg-lilac-soft"
              onClick={() => setPicked(columns.map((c) => c.key))}
            >
              انتخاب همه
            </button>
            <button
              type="button"
              className="rounded-full border border-plum/20 px-3 py-1 text-[0.7rem] text-plum hover:bg-lilac-soft"
              onClick={() => setPicked([])}
            >
              هیچ‌کدام
            </button>
          </div>

          <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
            {columns.map((column) => (
              <label key={column.key} className="flex cursor-pointer items-center gap-2 text-[0.78rem] text-ink">
                <input
                  type="checkbox"
                  checked={picked.includes(column.key)}
                  onChange={() => toggle(column.key)}
                  className="h-4 w-4 shrink-0 accent-[#800080]"
                />
                <span>{column.label}</span>
              </label>
            ))}
          </div>

          {error && (
            <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[0.72rem] text-red-700">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-primary btn-sm flex-1" onClick={() => void exportPdf()}>
              خروجی PDF
            </button>
            <button type="button" className="btn btn-ghost btn-sm flex-1" onClick={() => void exportExcel()}>
              خروجی اکسل
            </button>
          </div>
          <p className="mt-2 text-[0.66rem] leading-5 text-ink-soft/70">
            خروجی فقط از {rows.length} ردیفی که اکنون در فهرست می‌بینید ساخته می‌شود.
          </p>
        </div>,
          document.body,
        )}
    </div>
  );
}
