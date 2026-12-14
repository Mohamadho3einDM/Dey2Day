"use client";

import { useMemo, useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import type { DailySalesRow, ExpenseBreakdownRow, MonthlySalesRow, ProductSalesRow } from "@/lib/accounting/types";
import { formatMoney } from "@/lib/accounting/utils";

const PIE_COLORS = ["#800080", "#84cc16", "#c084fc", "#f59e0b", "#0ea5e9", "#ef4444", "#14b8a6", "#6366f1", "#ec4899", "#a3a3a3"];
const BAR_COLOR = "#800080";
const PIE_EMPTY_COLOR = "#ede9f5";

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

/** Donut («کیکی») built from SVG arcs; a single colour when empty. */
export function PieChart({
  slices,
  centerLabel,
  centerValue,
  size = 170,
}: {
  slices: PieSlice[];
  centerLabel?: string;
  centerValue?: string;
  size?: number;
}) {
  const total = slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
  const radius = 42;
  const cx = 50;
  const cy = 50;

  const paths = useMemo(() => {
    if (total <= 0) return [];
    const out: { d: string; color: string }[] = [];
    let angle = -90;
    for (const slice of slices) {
      const value = Math.max(0, slice.value);
      if (value <= 0) continue;
      const span = (value / total) * 360;
      let end = angle + span;
      // A full circle cannot be one arc; nudge the end so it still draws.
      if (span >= 359.99) end = angle + 359.5;
      const startRad = (angle * Math.PI) / 180;
      const endRad = (end * Math.PI) / 180;
      const x1 = cx + radius * Math.cos(startRad);
      const y1 = cy + radius * Math.sin(startRad);
      const x2 = cx + radius * Math.cos(endRad);
      const y2 = cy + radius * Math.sin(endRad);
      const large = span > 180 ? 1 : 0;
      out.push({
        d: `M ${cx} ${cy} L ${x1.toFixed(3)} ${y1.toFixed(3)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z`,
        color: slice.color,
      });
      angle += span;
    }
    return out;
  }, [slices, total]);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" role="img" aria-label={centerLabel ?? ""}>
      {total <= 0 ? (
        <circle cx={cx} cy={cy} r={radius} fill={PIE_EMPTY_COLOR} />
      ) : (
        paths.map((path, index) => <path key={index} d={path.d} fill={path.color} stroke="#fff" strokeWidth="0.7" />)
      )}
      <circle cx={cx} cy={cy} r={radius * 0.52} fill="#fff" />
      {centerValue && (
        <text x={cx} y={cy + (centerLabel ? 1 : 2.5)} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#4a1246">
          {centerValue}
        </text>
      )}
      {centerLabel && (
        <text x={cx} y={cy + 8} textAnchor="middle" fontSize="4.6" fill="#8a7a8d">
          {centerLabel}
        </text>
      )}
    </svg>
  );
}

function Legend({ slices, total }: { slices: PieSlice[]; total: number }) {
  if (slices.length === 0) return null;
  return (
    <ul className="min-w-0 flex-1 space-y-1.5 text-[0.74rem]">
      {slices.map((slice) => (
        <li key={slice.label} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-ink">{slice.label}</span>
          <span className="shrink-0 text-ink-soft">
            {faNumber(slice.value)} — {faNumber(total > 0 ? Math.round((slice.value / total) * 100) : 0)}٪
          </span>
        </li>
      ))}
    </ul>
  );
}

interface ReportsChartsProps {
  daily: DailySalesRow[];
  monthly: { month: string; label: string; total: number; count: number }[];
  products: ProductSalesRow[];
  breakdown: ExpenseBreakdownRow[];
  rangeTotal: number;
  cashflow?: { month: string; label: string; income: number; outcome: number }[];
}

/**
 * Visual reports: monthly sales bars, product and expense pies, and a cash
 * pie. Clicking a day of the last 14 days shows that day's money below.
 */
export function ReportsCharts({ daily, monthly, products, breakdown, rangeTotal, cashflow }: ReportsChartsProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selected = daily.find((row) => row.date === selectedDate) ?? null;

  const maxMonthly = Math.max(...monthly.map((row) => row.total), 1);
  const maxDaily = Math.max(...daily.map((row) => Math.max(row.total, row.income, row.outcome, row.purchases)), 1);

  const productSlices: PieSlice[] = products.map((row, index) => ({
    label: row.title,
    value: row.total,
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));
  const productTotal = productSlices.reduce((sum, slice) => sum + slice.value, 0);

  const expenseSlices: PieSlice[] = breakdown.map((row, index) => ({
    label: row.category,
    value: row.total,
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));

  const cashSlices: PieSlice[] = (cashflow ?? []).map((row, index) => ({
    label: row.label,
    value: row.income + row.outcome,
    color: PIE_COLORS[index % PIE_COLORS.length],
  }));
  const cashTotal = cashSlices.reduce((sum, slice) => sum + slice.value, 0);

  const dayBars = selected
    ? [
        { label: "فروش", value: selected.total, color: "#800080" },
        { label: "دریافت (دخل)", value: selected.income, color: "#84cc16" },
        { label: "پرداخت (خرج)", value: selected.outcome, color: "#ef4444" },
        { label: "خرید (هزینه‌ها)", value: selected.purchases, color: "#f59e0b" },
      ]
    : [];

  return (
    <>
      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <h2 className="text-sm font-semibold text-plum-deep">فروش ۱۴ روز اخیر</h2>
        <p className="mt-1 text-[0.68rem] leading-5 text-ink-soft">
          روی هر روز کلیک کنید تا دخل، خرج، فروش و خرید همان روز را ببینید.
        </p>
        <ul className="mt-4 space-y-1.5">
          {daily.map((row) => {
            const active = row.date === selectedDate;
            return (
              <li key={row.date}>
                <button
                  type="button"
                  onClick={() => setSelectedDate(active ? null : row.date)}
                  aria-pressed={active}
                  className={`flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-start transition ${
                    active ? "bg-plum/8 ring-1 ring-plum/25" : "hover:bg-plum/5"
                  }`}
                >
                  <span className="w-24 shrink-0 text-[0.68rem] text-ink-soft">{formatFaDate(row.date)}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-plum/8">
                    <span
                      className="block h-full rounded-full bg-plum/70"
                      style={{ width: `${Math.max(1, (row.total / maxDaily) * 100)}%` }}
                    />
                  </span>
                  <span className="w-28 shrink-0 text-end text-[0.7rem] text-ink">{faNumber(row.total)}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {selected && (
          <div className="mt-4 rounded-2xl border border-plum/12 bg-cream/50 p-4" role="status">
            <p className="text-[0.8rem] font-semibold text-plum-deep">
              روز {formatFaDate(selected.date)}
              <span className="ms-2 text-[0.7rem] font-normal text-ink-soft">
                فروش: {formatMoney(selected.total)} — {faNumber(selected.count)} فاکتور
              </span>
            </p>
            <div className="mt-3 space-y-2.5">
              {dayBars.map((bar) => (
                <div key={bar.label} className="flex items-center gap-3 text-[0.74rem]">
                  <span className="w-28 shrink-0 text-ink">{bar.label}</span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-plum/8">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${Math.max(bar.value > 0 ? 2 : 0, (bar.value / maxDaily) * 100)}%`, backgroundColor: bar.color }}
                    />
                  </span>
                  <span className="w-36 shrink-0 text-end text-ink-soft">{formatMoney(bar.value)}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-plum/8 pt-2 text-[0.74rem] text-plum-deep">
              خالص روز (دریافت − پرداخت): {formatMoney(selected.income - selected.outcome)}
            </p>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">نمودار فروش ماهانه</h2>
          {monthly.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">هنوز فروشی ثبت نشده است.</p>
          ) : (
            <div className="mt-4 flex h-44 items-end gap-2" dir="ltr" role="img" aria-label="نمودار فروش ماهانه">
              {monthly.map((row) => (
                <div key={row.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <span className="max-w-full truncate text-[0.62rem] text-ink-soft">{faNumber(row.total)}</span>
                  <div className="flex h-28 w-full items-end">
                    <div
                      className="w-full rounded-t-lg"
                      title={`${row.label}: ${formatMoney(row.total)}`}
                      style={{
                        height: `${Math.max(row.total > 0 ? 4 : 1, (row.total / maxMonthly) * 100)}%`,
                        backgroundColor: BAR_COLOR,
                      }}
                    />
                  </div>
                  <span className="max-w-full truncate text-[0.62rem] text-ink">{row.label}</span>
                  <span className="text-[0.6rem] text-ink-soft/70">{faNumber(row.count)} فاکتور</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">پرفروش‌ترین اقلام</h2>
          {products.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">هنوز فروشی ثبت نشده است.</p>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <PieChart slices={productSlices} centerLabel="جمع فروش" centerValue={faNumber(productTotal)} />
              <Legend slices={productSlices} total={productTotal} />
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">تفکیک هزینه‌ها — نمودار کیکی</h2>
          {breakdown.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">هزینه‌ای در این بازه ثبت نشده است.</p>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <PieChart slices={expenseSlices} centerLabel="جمع هزینه" centerValue={faNumber(rangeTotal)} />
              <Legend slices={expenseSlices} total={rangeTotal} />
            </div>
          )}
        </section>

        {cashflow && (
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">گردش صندوق (دریافت + پرداخت)</h2>
            {cashTotal <= 0 ? (
              <p className="mt-3 text-[0.78rem] text-ink-soft">گردشی در این ماه‌ها ثبت نشده است.</p>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <PieChart slices={cashSlices} centerLabel="گردش" centerValue={faNumber(cashTotal)} />
                <Legend slices={cashSlices} total={cashTotal} />
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
