"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { faNumber } from "@/lib/format";
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  formatJalaliDate,
  formatJalaliMonth,
  isoToJalali,
  jalaliMonthLength,
  jalaliToIso,
  jalaliWeekdayOfFirst,
  todayJalaliIso,
} from "@/lib/jalali";

interface JalaliDatePickerProps {
  id?: string;
  /** ISO Gregorian `YYYY-MM-DD`; empty means "not chosen yet". */
  value: string;
  onChange: (iso: string) => void;
  className?: string;
}

/**
 * A Persian calendar box that reads and writes ISO Gregorian dates, so the
 * server keeps storing plain `YYYY-MM-DD` values.
 */
export function JalaliDatePicker({ id, value, onChange, className }: JalaliDatePickerProps) {
  const [open, setOpen] = useState(false);
  // The panel is drawn in a portal on <body> (top layer, never clipped by a
  // table cell) and positioned fixed next to the button; it flips upward
  // when there is no room below.
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);
  const selected = isoToJalali(value);
  const [view, setView] = useState(() => {
    const start = selected ?? isoToJalali(todayJalaliIso())!;
    return { year: start.year, month: start.month };
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const place = () => {
      const rect = rootRef.current!.getBoundingClientRect();
      const panelH = panelRef.current?.offsetHeight ?? 380;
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
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target))
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shiftMonth = (delta: number) => {
    setView((current) => {
      const index = current.year * 12 + (current.month - 1) + delta;
      return { year: Math.floor(index / 12), month: (index % 12) + 1 };
    });
  };

  const length = jalaliMonthLength(view.year, view.month);
  const offset = jalaliWeekdayOfFirst(view.year, view.month);
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const pick = (day: number) => {
    onChange(jalaliToIso({ year: view.year, month: view.month, day }));
    setOpen(false);
  };

  const goToday = () => {
    const iso = todayJalaliIso();
    onChange(iso);
    const today = isoToJalali(iso)!;
    setView({ year: today.year, month: today.month });
    setOpen(false);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        id={id}
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`input flex items-center justify-between gap-2 text-right text-[0.85rem] ${
          className ?? ""
        }`}
      >
        <span className={value ? "text-ink" : "text-ink-soft/60"}>
          {value ? formatJalaliDate(value) : "انتخاب تاریخ شمسی"}
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-plum/60"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      </button>

      {open &&
        panelPos &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="تقویم شمسی"
            style={{
              position: "fixed",
              top: panelPos.top,
              left: panelPos.left,
              zIndex: 9999,
            }}
            className="w-[19rem] rounded-2xl border border-plum/15 bg-white p-3 shadow-xl"
            dir="rtl"
          >
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-12)}
              aria-label="سال قبل"
              className="rounded-lg px-2 py-1 text-[0.72rem] text-plum hover:bg-lilac-soft"
            >
              «سال
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="ماه قبل"
              className="rounded-lg px-2 py-1 text-sm text-plum hover:bg-lilac-soft"
            >
              ‹
            </button>
            <span className="text-[0.82rem] font-semibold text-plum-deep">
              {formatJalaliMonth(view.year, view.month)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="ماه بعد"
              className="rounded-lg px-2 py-1 text-sm text-plum hover:bg-lilac-soft"
            >
              ›
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(12)}
              aria-label="سال بعد"
              className="rounded-lg px-2 py-1 text-[0.72rem] text-plum hover:bg-lilac-soft"
            >
              سال»
            </button>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[0.65rem] text-ink-soft/70">
            {JALALI_WEEKDAYS.map((weekday) => (
              <span key={weekday} className="py-1">
                {weekday}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1 text-center">
            {cells.map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} />;
              const active =
                selected?.year === view.year &&
                selected.month === view.month &&
                selected.day === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => pick(day)}
                  className={`rounded-lg py-1.5 text-[0.78rem] transition ${
                    active
                      ? "bg-plum text-white"
                      : "text-ink hover:bg-lilac-soft hover:text-plum-deep"
                  }`}
                >
                  {faNumber(day)}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-plum/8 pt-2">
            <button
              type="button"
              onClick={goToday}
              className="rounded-lg px-2 py-1 text-[0.72rem] text-plum hover:bg-lilac-soft"
            >
              امروز
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="rounded-lg px-2 py-1 text-[0.72rem] text-ink-soft hover:bg-cream"
              >
                پاک کردن
              </button>
            )}
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
