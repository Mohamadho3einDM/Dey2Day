import Link from "next/link";
import { faNumber, formatFaDate } from "@/lib/format";
import {
  getCashflow,
  getDailySales,
  getDebtors,
  getExpenseBreakdown,
  getMonthlySales,
  getNetIncomeReport,
  getOverview,
  getProductSales,
  monthLabel,
  weekStartOf,
} from "@/lib/accounting/reports";
import {
  addDaysIso,
  formatMoney,
  isValidIsoDate,
  monthStartIso,
  todayIso,
} from "@/lib/accounting/utils";
import type { NetIncomeGroup } from "@/lib/accounting/types";
import { NetIncomeFilter } from "@/components/admin/accounting/net-income-filter";
import { BalancePanel } from "@/components/admin/accounting/balance-panel";
import { ReportsCharts } from "@/components/admin/accounting/reports-charts";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";

export const dynamic = "force-dynamic";

const RANGES = [
  { value: "month", label: "این ماه" },
  { value: "30", label: "۳۰ روز" },
  { value: "90", label: "۹۰ روز" },
];

const INCOME_RANGES = [
  { value: "today", label: "امروز" },
  { value: "week", label: "این هفته" },
  { value: "month", label: "این ماه" },
  { value: "30", label: "۳۰ روز" },
  { value: "90", label: "۹۰ روز" },
  { value: "year", label: "سال اخیر" },
];

interface PageProps {
  searchParams: Promise<{
    range?: string;
    irange?: string;
    from?: string;
    to?: string;
    group?: string;
  }>;
}

export default async function ReportsPage({ searchParams }: PageProps) {
  const session = await requirePage("reports");
  const { range = "month", irange = "month", from: fromParam, to: toParam, group: groupParam } =
    await searchParams;
  const today = todayIso();
  const from =
    range === "30"
      ? shiftDays(today, -29)
      : range === "90"
        ? shiftDays(today, -89)
        : monthStartIso(today);

  // Net-income range: presets or a custom Jalali range from the filter form.
  const incomeGroup: NetIncomeGroup =
    groupParam === "week" || groupParam === "month" ? groupParam : "day";
  const customValid =
    irange === "custom" &&
    typeof fromParam === "string" &&
    typeof toParam === "string" &&
    isValidIsoDate(fromParam) &&
    isValidIsoDate(toParam) &&
    fromParam <= toParam;
  let incomeFrom: string;
  let incomeTo: string;
  if (customValid) {
    incomeFrom = fromParam as string;
    incomeTo = toParam as string;
  } else if (irange === "today") {
    incomeFrom = today;
    incomeTo = today;
  } else if (irange === "week") {
    incomeFrom = weekStartOf(today);
    incomeTo = today;
  } else if (irange === "30") {
    incomeFrom = addDaysIso(today, -29);
    incomeTo = today;
  } else if (irange === "90") {
    incomeFrom = addDaysIso(today, -89);
    incomeTo = today;
  } else if (irange === "year") {
    incomeFrom = addDaysIso(today, -364);
    incomeTo = today;
  } else {
    incomeFrom = monthStartIso(today);
    incomeTo = today;
  }
  const activeIncomeRange = customValid ? "custom" : irange;

  const [
    overview,
    daily,
    monthly,
    products,
    debtors,
    breakdown,
    cashflow,
    openInvoices,
    sourceCards,
    netIncome,
  ] = await Promise.all([
    getOverview(),
    getDailySales(14),
    getMonthlySales(6),
    getProductSales(8),
    getDebtors(),
    getExpenseBreakdown(from, today),
    getCashflow(6),
    listInvoices({ status: "open" }),
    listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    getNetIncomeReport(incomeFrom, incomeTo, incomeGroup),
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
            درآمد ناخالص = مجموع دریافتی‌ها. درآمد خالص = دریافتی‌ها منهای هزینه‌ها و
            پرداخت‌ها. سود تقریبی = فروش منهای هزینه‌ها و پرداخت‌های خروجی.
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
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-plum-deep">درآمد خالص و ناخالص</h2>
            <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
              درآمد ناخالص مجموع دریافتی‌هاست. از آن، هزینه‌ها و پرداخت‌ها کم می‌شود تا درآمد
              خالص به دست بیاید. بازه و تفکیک روزانه، هفتگی یا ماهانه را انتخاب کنید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {INCOME_RANGES.map((item) => {
              const active = item.value === activeIncomeRange;
              return (
                <Link
                  key={item.value}
                  href={`/admin/accounting/reports?irange=${item.value}&group=${incomeGroup}`}
                  className={`rounded-full px-3 py-1.5 text-[0.72rem] transition ${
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

        <NetIncomeFilter from={incomeFrom} to={incomeTo} group={incomeGroup} />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-plum/10 bg-cream/40 p-4">
            <p className="text-[0.7rem] text-ink-soft">درآمد ناخالص (دریافتی‌ها)</p>
            <p className="mt-1.5 text-[1.05rem] font-semibold text-goose">
              {formatMoney(netIncome.receipts)}
            </p>
          </div>
          <div className="rounded-2xl border border-plum/10 bg-cream/40 p-4">
            <p className="text-[0.7rem] text-ink-soft">هزینه‌ها</p>
            <p className="mt-1.5 text-[1.05rem] font-semibold text-amber-700">
              {formatMoney(netIncome.expenses)}
            </p>
          </div>
          <div className="rounded-2xl border border-plum/10 bg-cream/40 p-4">
            <p className="text-[0.7rem] text-ink-soft">پرداخت‌ها</p>
            <p className="mt-1.5 text-[1.05rem] font-semibold text-red-700/80">
              {formatMoney(netIncome.paymentsOut)}
            </p>
          </div>
          <div className="rounded-2xl border border-plum/10 bg-cream/40 p-4">
            <p className="text-[0.7rem] text-ink-soft">درآمد خالص</p>
            <p
              className={`mt-1.5 text-[1.05rem] font-semibold ${
                netIncome.net < 0 ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {formatMoney(netIncome.net)}
            </p>
          </div>
        </div>

        <p className="mt-3 text-[0.68rem] text-ink-soft">
          بازه: {formatFaDate(netIncome.from)} تا {formatFaDate(netIncome.to)}
        </p>

        {netIncome.rows.length === 0 ? (
          <p className="mt-3 text-[0.78rem] text-ink-soft">در این بازه دریافتی یا پرداختی ثبت نشده است.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-[0.78rem]">
              <thead>
                <tr className="text-[0.66rem] text-ink-soft/70">
                  <th className="px-3 py-2.5 text-start font-medium">
                    {incomeGroup === "month" ? "ماه" : incomeGroup === "week" ? "هفته" : "روز"}
                  </th>
                  <th className="px-3 py-2.5 text-start font-medium">دریافتی‌ها</th>
                  <th className="px-3 py-2.5 text-start font-medium">هزینه‌ها</th>
                  <th className="px-3 py-2.5 text-start font-medium">پرداخت‌ها</th>
                  <th className="px-3 py-2.5 text-end font-medium">درآمد خالص</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {netIncome.rows.map((row) => (
                  <tr key={row.key}>
                    <td className="px-3 py-2.5 text-ink">
                      {incomeGroup === "month"
                        ? monthLabel(row.key.slice(0, 7))
                        : incomeGroup === "week"
                          ? `هفتهٔ ${formatFaDate(row.key)}`
                          : formatFaDate(row.key)}
                    </td>
                    <td className="px-3 py-2.5 text-goose">{faNumber(row.receipts)}</td>
                    <td className="px-3 py-2.5 text-amber-700">{faNumber(row.expenses)}</td>
                    <td className="px-3 py-2.5 text-red-700/80">{faNumber(row.paymentsOut)}</td>
                    <td
                      className={`px-3 py-2.5 text-end font-medium ${
                        row.net < 0 ? "text-red-700" : "text-ink"
                      }`}
                    >
                      {faNumber(row.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-plum/15 font-semibold text-plum-deep">
                  <td className="px-3 py-2.5">جمع</td>
                  <td className="px-3 py-2.5">{faNumber(netIncome.receipts)}</td>
                  <td className="px-3 py-2.5">{faNumber(netIncome.expenses)}</td>
                  <td className="px-3 py-2.5">{faNumber(netIncome.paymentsOut)}</td>
                  <td className="px-3 py-2.5 text-end">{faNumber(netIncome.net)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <ReportsCharts
        daily={daily}
        monthly={monthly.map((row) => ({ ...row, label: monthLabel(row.month) }))}
        products={products}
        breakdown={breakdown}
        rangeTotal={rangeTotal}
        cashflow={cashflow.map((row) => ({ ...row, label: monthLabel(row.month) }))}
      />

      <div className="mt-6">
        <BalancePanel customers={debtors} openInvoices={settleableInvoices} cards={sourceCards} today={today} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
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

        <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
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
    </div>
  );
}

/** Simple ISO date shift for the range filter. */
function shiftDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
