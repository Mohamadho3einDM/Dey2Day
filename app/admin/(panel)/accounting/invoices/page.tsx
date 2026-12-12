import Link from "next/link";
import { faNumber, formatFaDate } from "@/lib/format";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import type { InvoiceStatus } from "@/lib/accounting/types";
import { INVOICE_EXPORT_COLUMNS } from "@/lib/accounting/export-columns";
import { ExportMenu } from "@/components/admin/accounting/export-menu";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONES,
  formatMoney,
} from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "open", label: "باز" },
  { value: "draft", label: "پیش‌نویس" },
  { value: "issued", label: "قطعی" },
  { value: "debt", label: "دارای بدهی" },
  { value: "settled", label: "تسویه‌شده" },
  { value: "canceled", label: "لغوشده" },
];

interface PageProps {
  searchParams: Promise<{ status?: string; q?: string }>;
}

export default async function InvoiceListPage({ searchParams }: PageProps) {
  await requirePage("invoices");
  const { status = "all", q = "" } = await searchParams;
  const invoices = await listInvoices({
    status: status as InvoiceStatus | "all" | "open",
    q: q || undefined,
  });

  const totals = invoices.reduce(
    (sum, invoice) => {
      if (invoice.status === "canceled" || invoice.status === "draft") return sum;
      return {
        total: sum.total + invoice.total,
        paid: sum.paid + invoice.paid,
        due: sum.due + invoice.balance,
      };
    },
    { total: 0, paid: 0, due: 0 },
  );

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
          <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">فاکتورهای فروش</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {faNumber(invoices.length)} فاکتور — فروش {formatMoney(totals.total)} — مانده{" "}
            {formatMoney(totals.due)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/accounting/invoices/new" className="btn btn-primary btn-sm">
            فاکتور جدید
          </Link>
          <ExportMenu
            title="فهرست فاکتورهای فروش"
            fileBase="invoices"
            kind="invoices"
            columns={INVOICE_EXPORT_COLUMNS}
            rows={invoices}
            toTextRow={(row) =>
              Object.fromEntries(INVOICE_EXPORT_COLUMNS.map((c) => [c.key, c.text(row)]))
            }
            toRawRow={(row) =>
              Object.fromEntries(INVOICE_EXPORT_COLUMNS.map((c) => [c.key, c.raw(row)]))
            }
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          const href = filter.value === "all" ? "/admin/accounting/invoices" : `/admin/accounting/invoices?status=${filter.value}`;
          return (
            <Link
              key={filter.value}
              href={href}
              className={`rounded-full px-3.5 py-1.5 text-[0.76rem] transition ${
                active
                  ? "bg-plum text-white"
                  : "border border-plum/15 bg-white/70 text-ink-soft hover:text-plum"
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <form action="/admin/accounting/invoices" method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          className="input"
          placeholder="جست‌وجو در نام یا کد مشتری، شمارهٔ فاکتور یا توضیحات…"
          aria-label="جست‌وجوی فاکتور"
        />
        <button type="submit" className="btn btn-ghost btn-sm shrink-0">
          جست‌وجو
        </button>
      </form>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        {invoices.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-ink-soft">فاکتوری پیدا نشد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">شماره</th>
                  <th className="px-4 py-3 text-start font-medium">تاریخ</th>
                  <th className="px-4 py-3 text-start font-medium">مشتری</th>
                  <th className="px-4 py-3 text-start font-medium">ثبت‌کننده</th>
                  <th className="px-4 py-3 text-start font-medium">مبلغ</th>
                  <th className="px-4 py-3 text-start font-medium">مانده</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {invoices.map((invoice) => (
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
    </div>
  );
}
