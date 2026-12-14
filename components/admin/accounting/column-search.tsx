"use client";

import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";

/**
 * Per-column search for the accounting tables.
 * One small input sits under every table header; typing in it keeps only
 * the rows whose shown text in that column contains the typed words.
 * Persian and Arabic digits and letters count as the same, so «۱۲۳» and
 * «123» and «1,230» all find the same rows.
 */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/‌/g, " ")
    .replace(/[,٬،]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * True when every typed query is found in the matching column text.
 * `values` and `queries` must line up by index, column by column.
 */
export function matchesColumnQueries(
  values: (string | null | undefined)[],
  queries: (string | null | undefined)[],
): boolean {
  return queries.every((query, index) => {
    const needle = normalizeSearchText(query);
    return !needle || normalizeSearchText(values[index]).includes(needle);
  });
}

interface ColumnSearchInputProps {
  /** Column name, used for the accessible label. */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** The small search box shown under one table header. */
export function ColumnSearchInput({ label, value, onChange }: ColumnSearchInputProps) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="جست‌وجو…"
      aria-label={`جست‌وجو بر اساس ${label}`}
      className="w-full min-w-[64px] rounded-lg border border-plum/15 bg-white px-1.5 py-1 text-[0.66rem] font-normal text-ink outline-none placeholder:text-ink-soft/40 focus:border-plum/50"
    />
  );
}


export interface ColumnSelectOption {
  value: string;
  label: string;
}

/** Distinct non-empty values, sorted in Persian order. */
export function distinctValues(values: (string | null | undefined)[]): string[] {
  const seen = Array.from(new Set(values.map((value) => (value ?? "").trim()).filter(Boolean)));
  return seen.sort((a, b) => a.localeCompare(b, "fa"));
}

/** True when the ISO day (YYYY-MM-DD) sits between the two picked days, inclusive. */
export function inDateRange(isoDate: string | null | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  const day = (isoDate ?? "").slice(0, 10);
  if (!day) return false;
  const start = from && to && from > to ? to : from;
  const end = from && to && from > to ? from : to;
  if (start && day < start) return false;
  if (end && day > end) return false;
  return true;
}

interface ColumnSelectFilterProps {
  /** Column name, used for the accessible label. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ColumnSelectOption[];
}

/** A drop-down under one table header; the first choice (همه) clears the filter. */
export function ColumnSelectFilter({ label, value, onChange, options }: ColumnSelectFilterProps) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={"فیلتر " + label}
      className="w-full min-w-[80px] rounded-lg border border-plum/15 bg-white px-1.5 py-1 text-[0.66rem] font-normal text-ink outline-none focus:border-plum/50"
    >
      <option value="">همه</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

interface DateRangeFilterProps {
  from: string;
  to: string;
  onFromChange: (iso: string) => void;
  onToChange: (iso: string) => void;
  idPrefix: string;
}

/** From/to Jalali calendar pickers shown above a table, filtering rows by their date. */
export function DateRangeFilter({ from, to, onFromChange, onToChange, idPrefix }: DateRangeFilterProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-44">
        <span className="mb-1 block text-[0.66rem] text-ink-soft">از تاریخ</span>
        <JalaliDatePicker id={idPrefix + "-from"} value={from} onChange={onFromChange} />
      </div>
      <div className="w-44">
        <span className="mb-1 block text-[0.66rem] text-ink-soft">تا تاریخ</span>
        <JalaliDatePicker id={idPrefix + "-to"} value={to} onChange={onToChange} />
      </div>
      {(from || to) && (
        <button
          type="button"
          onClick={() => {
            onFromChange("");
            onToChange("");
          }}
          className="rounded-full border border-plum/20 px-2.5 py-1 text-[0.66rem] text-plum transition hover:bg-lilac-soft"
        >
          پاک‌کردن بازه ✕
        </button>
      )}
    </div>
  );
}

interface ClearColumnFiltersProps {
  /** True when at least one column search box has text. */
  active: boolean;
  onClear: () => void;
}

/** Button that empties every column search box of the table. */
export function ClearColumnFilters({ active, onClear }: ClearColumnFiltersProps) {
  if (!active) return null;
  return (
    <button
      type="button"
      onClick={onClear}
      className="rounded-full border border-plum/20 px-2.5 py-1 text-[0.66rem] text-plum transition hover:bg-lilac-soft"
    >
      پاک‌کردن جست‌وجوها ✕
    </button>
  );
}
