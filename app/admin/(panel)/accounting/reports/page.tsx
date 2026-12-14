import Link from "next/link";
import { faNumber, formatFaDate } from "@/lib/format";
import {
  getCashflow,
  getDailySales,
  getDebtors,
  getExpenseBreakdown,
  getMonthlySales,
  getOverview,
  getProductSales,
  monthLabel,
} from "@/lib/accounting/reports";
import { formatMoney, monthStartIso, todayIso } from "@/lib/accounting/utils";
import { BalancePanel } from "@/components/admin/accounting/balance-panel";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";

export const dynamic = "force-dynamic";

const RANGES = [
  { value: "month", label: "این ماه" },
  { value: "30", label: "۳۰ روز" },
  { value: "90", label: "۹۰ روز" },
];

interface PageProps {
  searchParams: Promise<{ range?: string }>;
}

export default async function ReportsPage({ searchParams }: PageProps) {
  const session = await requirePage("reports");
  const { range = "month" } = await searchParams;
  const today = todayIso();
  const from =
    range === "30"
      ? shiftDays(today, -29)
      : range === "90"
        ? shiftDays(today, -89)
        : monthStartIso(today);

  const [overview, daily, monthly, products, debtors, breakdown, cashflow, openInvoices, sourceCards] =
    await Promise.all([
      getOverview(),
      getDailySales(14),
      getMonthlySales(6),
      getProductSales(8),
      getDebtors(),
      getExpenseBreakdown(from, today),
      getCashflow(6),
      listInvoices({ status: "open" }),
      listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    ]);

  const settleableInvoices = openInvoices
    .filter((invoice) => invoice.customerId && invoice.balance > 0)
    .map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      customerId: invoice.customerId,
      balance: invoice.balance,
      issueDate: invoice.issueDate,
    }));

  const maxDaily = Math.max(...daily.map((row) => row.total), 1);
  const maxProduct = Math.max(...products.map((row) => row.total), 1);
  const rangeTotal = breakdown.reduce((sum, row) => sum + row.total, 0);

  const cards = [
    { label: "فروش این ماه", value: formatMoney(overview.monthSales) },
    { label: "هزینهٔ این ماه", value: formatMoney(overview.monthExpenses) },
    { label: "سود تقریبی ماه", value: formatMoney(overview.monthProfit) },
    { label: "مطالبات", value: formatMoney(overview.receivables) },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
          <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">گزارش‌های مدیریتی</h1>
          <p className="mt-2 text-sm text-ink-soft">
            سود تقریبی = فروش منهای هزینه‌ها. بهای تمام‌شدهٔ دقیق در فاز بعدی اضافه می‌شود.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {RANGES.map((item) => {
            const active = item.value === range;
            return (
              <Link
                key={item.value}
                href={`/admin/accounting/reports?range=${item.value}`}
                className={`rounded-full px-3.5 py-1.5 text-[0.76rem] transition ${
                  active
                    ? "bg-plum text-white"
                    : "border border-plum/15 bg-white/70 text-ink-soft hover:text-plum"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
          <div key={card.label} className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <p className="text-[0.72rem] text-ink-soft">{card.label}</p>
            <p className="mt-2 text-[1.2rem] font-semibold text-plum-deep">{card.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <h2 className="text-sm font-semibold text-plum-deep">فروش ۱۴ روز اخیر</h2>
        <ul className="mt-4 space-y-2.5">
          {daily.map((row) => (
            <li key={row.date} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-[0.68rem] text-ink-soft">
                {formatFaDate(row.date)}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-plum/8">
                <div
                  className="h-full rounded-full bg-plum/70"
                  style={{ width: `${Math.max(1, (row.total / maxDaily) * 100)}%` }}
                />
              </div>
              <span className="w-28 shrink-0 text-end text-[0.7rem] text-ink">
                {faNumber(row.total)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <BalancePanel customers={debtors} openInvoices={settleableInvoices} cards={sourceCards} today={today} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">فروش ماهانه</h2>
          <table className="mt-3 w-full text-[0.78rem]">
            <thead>
              <tr className="text-[0.66rem] text-ink-soft/70">
                <th className="py-2 text-start font-medium">ماه</th>
                <th className="py-2 text-start font-medium">تعداد</th>
                <th className="py-2 text-end font-medium">مبلغ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-plum/6">
              {monthly.map((row) => (
                <tr key={row.month}>
                  <td className="py-2 text-ink">{monthLabel(row.month)}</td>
                  <td className="py-2 text-ink-soft">{faNumber(row.count)}</td>
                  <td className="py-2 text-end text-ink">{faNumber(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">پرفروش‌ترین اقلام</h2>
          {products.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">هنوز فروشی ثبت نشده است.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {products.map((row) => (
                <li key={row.title}>
                  <div className="flex items-center justify-between text-[0.74rem]">
                    <span className="text-ink">{row.title}</span>
                    <span className="text-ink-soft">
                      {faNumber(row.quantity)} — {faNumber(row.total)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-plum/8">
                    <div
                      className="h-full rounded-full bg-goose"
                      style={{ width: `${Math.max(2, (row.total / maxProduct) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">بدهکاران و بستانکاران</h2>
          {debtors.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">همه تسویه‌اند.</p>
          ) : (
            <ul className="mt-3 divide-y divide-plum/6 text-[0.78rem]">
              {debtors.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="text-ink">
                    {row.name}
                    {row.code && (
                      <span className="ms-2 text-[0.66rem] text-ink-soft/60" dir="ltr">
                        {row.code}
                      </span>
                    )}
                    {row.phone && (
                      <span className="ms-2 text-[0.68rem] text-ink-soft/70" dir="ltr">
                        {row.phone}
                      </span>
                    )}
                  </span>
                  <span
                    className={`font-medium ${row.balance > 0 ? "text-amber-700" : "text-goose"}`}
                  >
                    {formatMoney(Math.abs(row.balance))}
                    <span className="ms-1 text-[0.66rem] font-normal">
                      {row.balance > 0 ? "بدهکار" : "بستانکار"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">
            تفکیک هزینه‌ها — {RANGES.find((item) => item.value === range)?.label}
          </h2>
          {breakdown.length === 0 ? (
            <p className="mt-3 text-[0.78rem] text-ink-soft">هزینه‌ای در این بازه ثبت نشده است.</p>
          ) : (
            <>
              <ul className="mt-3 space-y-2 text-[0.78rem]">
                {breakdown.map((row) => (
                  <li key={row.category} className="flex items-center justify-between gap-2">
                    <span className="text-ink">{row.category}</span>
                    <span className="text-ink-soft">
                      {faNumber(row.total)} —{" "}
                      {faNumber(Math.round((row.total / (rangeTotal || 1)) * 100))}٪
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-plum/8 pt-2 text-[0.74rem] text-plum-deep">
                مجموع: {formatMoney(rangeTotal)}
              </p>
            </>
          )}
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">گردش صندوق</h2>
          <p className="mt-1 text-[0.68rem] text-ink-soft">
            دریافتی‌ها از مشتری و پرداختی‌ها؛ هزینه‌های ثبت‌شده در ستون پرداخت آمده‌اند.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[0.78rem]">
            <thead>
              <tr className="text-[0.66rem] text-ink-soft/70">
                <th className="px-5 py-3 text-start font-medium">ماه</th>
                <th className="px-4 py-3 text-start font-medium">دریافت</th>
                <th className="px-4 py-3 text-start font-medium">پرداخت</th>
                <th className="px-5 py-3 text-end font-medium">خالص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-plum/6">
              {cashflow.map((row) => (
                <tr key={row.month}>
                  <td className="px-5 py-2.5 text-ink">{monthLabel(row.month)}</td>
                  <td className="px-4 py-2.5 text-goose">{faNumber(row.income)}</td>
                  <td className="px-4 py-2.5 text-red-700/80">{faNumber(row.outcome)}</td>
                  <td className="px-5 py-2.5 text-end font-medium text-ink">
                    {faNumber(row.income - row.outcome)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Simple ISO date shift for the range filter. */
function shiftDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
