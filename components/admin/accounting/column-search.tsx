"use client";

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
