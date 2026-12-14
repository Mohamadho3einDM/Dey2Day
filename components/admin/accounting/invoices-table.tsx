"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import type { Invoice } from "@/lib/accounting/types";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONES,
  formatMoney,
} from "@/lib/accounting/utils";
import {
  ClearColumnFilters,
  ColumnSearchInput,
  ColumnSelectFilter,
  DateRangeFilter,
  distinctValues,
  inDateRange,
  matchesColumnQueries,
} from "@/components/admin/accounting/column-search";

interface InvoicesTableProps {
  invoices: Invoice[];
}

/** Invoice totals shown above the table, from the rows that pass the search. */
export function invoiceColumnTotals(invoices: Invoice[]): { total: number; due: number } {
  return invoices.reduce(
    (sum, invoice) => {
      if (invoice.status === "canceled" || invoice.status === "draft") return sum;
      return { total: sum.total + invoice.total, due: sum.due + invoice.balance };
    },
    { total: 0, due: 0 },
  );
}

export function InvoicesTable({ invoices }: InvoicesTableProps) {
  // One search box under each table header; a row must match every filled box.
  const [qNumber, setQNumber] = useState("");
  const [qCustomer, setQCustomer] = useState("");
  const [qCreator, setQCreator] = useState("");
  const [qAmount, setQAmount] = useState("");
  const [qBalance, setQBalance] = useState("");
  const [qStatus, setQStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const clearFilters = () => {
    setQNumber("");
    setQCustomer("");
    setQCreator("");
    setQAmount("");
    setQBalance("");
    setQStatus("");
    setDateFrom("");
    setDateTo("");
  };
  const hasColumnFilters = [qNumber, qCustomer, qCreator, qAmount, qBalance, qStatus, dateFrom, dateTo].some(Boolean);
  const creatorOptions = useMemo(() => {
    const options = distinctValues(invoices.map((invoice) => invoice.createdByName)).map((name) => ({
      value: name,
      label: name,
    }));
    if (invoices.some((invoice) => !invoice.createdByName)) {
      options.push({ value: "__none", label: "بدون ثبت‌کننده" });
    }
    return options;
  }, [invoices]);
  const statusOptions = useMemo(
    () =>
      distinctValues(invoices.map((invoice) => invoice.status)).map((status) => ({
        value: status,
        label: INVOICE_STATUS_LABELS[status] ?? status,
      })),
    [invoices],
  );
  const visibleInvoices = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          matchesColumnQueries(
            [
              String(faNumber(invoice.number)),
              formatFaDate(invoice.issueDate),
              invoice.customerName + " " + invoice.customerCode + " " + invoice.customerPhone,
              invoice.createdByName ?? "",
              formatMoney(invoice.total),
              formatMoney(invoice.balance),
              INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status,
            ],
            [qNumber, "", qCustomer, "", qAmount, qBalance, ""],
          ) &&
          inDateRange(invoice.issueDate, dateFrom, dateTo) &&
          (!qCreator ||
            (qCreator === "__none" ? !invoice.createdByName : invoice.createdByName === qCreator)) &&
          (!qStatus || invoice.status === qStatus),
      ),
    [invoices, qNumber, qCustomer, qAmount, qBalance, qCreator, qStatus, dateFrom, dateTo],
  );
  const totals = invoiceColumnTotals(visibleInvoices);

  const head = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    cls: string,
    width: string,
  ) => (
    <th className={`${cls} align-top`}>
      <span>{label}</span>
      <span className="mt-1.5 block" style={{ minWidth: width }}>
        <ColumnSearchInput label={label} value={value} onChange={onChange} />
      </span>
    </th>
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 text-[0.72rem] text-ink-soft">
        <span>
          {faNumber(visibleInvoices.length)} فاکتور — فروش {formatMoney(totals.total)} — مانده{" "}
          {formatMoney(totals.due)}
        </span>
        <ClearColumnFilters active={hasColumnFilters} onClear={clearFilters} />
      </div>
      <div className="mt-3">
        <DateRangeFilter
          idPrefix="invoices-date"
          from={dateFrom}
          to={dateTo}
          onFromChange={setDateFrom}
          onToChange={setDateTo}
        />
      </div>

      <section className="mt-4 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        {visibleInvoices.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-ink-soft">
            {invoices.length === 0
              ? "فاکتوری پیدا نشد."
              : "فاکتوری با این جست‌وجو پیدا نشد."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  {head("شماره", qNumber, setQNumber, "px-5 py-3 text-start font-medium", "90px")}
                  <th className="px-4 py-3 text-start font-medium align-top"><span>تاریخ</span></th>
                  {head("مشتری", qCustomer, setQCustomer, "px-4 py-3 text-start font-medium", "150px")}
                  <th className="px-4 py-3 text-start font-medium align-top"><span>ثبت‌کننده</span><span className="mt-1.5 block" style={{minWidth:"110px"}}><ColumnSelectFilter label="ثبت‌کننده" value={qCreator} onChange={setQCreator} options={creatorOptions} /></span></th>
                  {head("مبلغ", qAmount, setQAmount, "px-4 py-3 text-start font-medium", "110px")}
                  {head("مانده", qBalance, setQBalance, "px-4 py-3 text-start font-medium", "110px")}
                  <th className="px-4 py-3 text-start font-medium align-top"><span>وضعیت</span><span className="mt-1.5 block" style={{minWidth:"110px"}}><ColumnSelectFilter label="وضعیت" value={qStatus} onChange={setQStatus} options={statusOptions} /></span></th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {visibleInvoices.map((invoice) => (
                  <tr key={invoice.id} className="text-[0.82rem] transition hover:bg-cream/60">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-plum-deep">
                      {faNumber(invoice.number)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {formatFaDate(invoice.issueDate)}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {invoice.customerName}
                      {invoice.customerCode && (
                        <span className="mt-0.5 block text-[0.66rem] text-ink-soft/70" dir="ltr">
                          {invoice.customerCode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{invoice.createdByName || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {formatMoney(invoice.total)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={invoice.balance > 0 ? "text-amber-700" : "text-goose"}>
                        {formatMoney(invoice.balance)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.64rem] ${
                          INVOICE_STATUS_TONES[invoice.status] ?? "bg-plum/10"
                        }`}
                      >
                        {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-end">
                      <Link
                        href={`/admin/accounting/invoices/${invoice.id}`}
                        className="text-[0.72rem] text-plum hover:underline"
                      >
                        مشاهده
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
