import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceActions } from "@/components/admin/accounting/invoice-actions";
import { PrintButton } from "@/components/admin/accounting/print-button";
import { faNumber, formatFaDate } from "@/lib/format";
import { getInvoice } from "@/lib/accounting/invoices";
import { listPayments } from "@/lib/accounting/payments";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONES,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  formatQuantity,
  todayIso,
} from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  const payments = await listPayments({ invoiceId: id, limit: 50 });

  return (
    <div className="mx-auto max-w-5xl">
      <style>{`
        @media print {
          body { background: #fff; }
          .no-print { display: none !important; }
          .print-sheet {
            border: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            background: #fff !important;
          }
          @page { margin: 14mm; }
        }
      `}</style>

      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/admin/accounting/invoices"
            className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-plum"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
            بازگشت به فاکتورها
          </Link>
          <h1 className="mt-2 text-[1.5rem] leading-tight text-plum-deep">
            فاکتور شمارهٔ {faNumber(invoice.number)}
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            {invoice.customerName} — {formatFaDate(invoice.issueDate)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-[0.7rem] ${
              INVOICE_STATUS_TONES[invoice.status] ?? "bg-plum/10"
            }`}
          >
            {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
          </span>
          <PrintButton />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_0.9fr]">
        <section className="print-sheet rounded-3xl border border-plum/10 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-plum/10 pb-5">
            <div>
              <p className="font-display text-xl text-plum-deep">
                Dey<span className="text-lilac">2</span>day
              </p>
              <p className="mt-1 text-[0.72rem] text-ink-soft">قنادی دی — آرشیو و کارگاه</p>
              <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">مازندران، تنکابن</p>
            </div>
            <div className="text-end">
              <p className="text-[0.72rem] text-ink-soft">شمارهٔ فاکتور</p>
              <p className="text-lg font-semibold text-plum-deep">{faNumber(invoice.number)}</p>
              <p className="mt-1 text-[0.72rem] text-ink-soft">
                {formatFaDate(invoice.issueDate)}
              </p>
            </div>
          </div>

          <div className="grid gap-3 py-4 text-[0.8rem] sm:grid-cols-2">
            <p>
              <span className="text-ink-soft">خریدار: </span>
              <span className="font-medium text-ink">{invoice.customerName}</span>
            </p>
            <p>
              <span className="text-ink-soft">تماس: </span>
              <span className="text-ink" dir="ltr">
                {invoice.customerPhone || "—"}
              </span>
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-[0.8rem]">
              <thead>
                <tr className="border-y border-plum/10 text-[0.68rem] text-ink-soft/70">
                  <th className="py-2 text-start font-medium">#</th>
                  <th className="py-2 text-start font-medium">شرح</th>
                  <th className="py-2 text-start font-medium">تعداد</th>
                  <th className="py-2 text-start font-medium">قیمت واحد</th>
                  <th className="py-2 text-start font-medium">تخفیف</th>
                  <th className="py-2 text-end font-medium">جمع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {invoice.items.map((item, index) => (
                  <tr key={item.id}>
                    <td className="py-2.5 text-ink-soft">{faNumber(index + 1)}</td>
                    <td className="py-2.5 text-ink">
                      {item.title}
                      <span className="text-[0.68rem] text-ink-soft/70"> ({item.unit})</span>
                    </td>
                    <td className="py-2.5 text-ink-soft">{formatQuantity(item.quantity)}</td>
                    <td className="py-2.5 text-ink-soft">{faNumber(item.unitPrice)}</td>
                    <td className="py-2.5 text-ink-soft">{faNumber(item.discount)}</td>
                    <td className="py-2.5 text-end font-medium text-ink">
                      {faNumber(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-end gap-1.5 border-t border-plum/10 pt-4 text-[0.82rem]">
            <p className="flex w-full max-w-xs justify-between">
              <span className="text-ink-soft">جمع اقلام</span>
              <span>{formatMoney(invoice.subtotal)}</span>
            </p>
            <p className="flex w-full max-w-xs justify-between">
              <span className="text-ink-soft">تخفیف</span>
              <span>{formatMoney(invoice.discount)}</span>
            </p>
            <p className="flex w-full max-w-xs justify-between border-t border-plum/10 pt-1.5 font-semibold text-plum-deep">
              <span>مبلغ نهایی</span>
              <span>{formatMoney(invoice.total)}</span>
            </p>
            <p className="flex w-full max-w-xs justify-between">
              <span className="text-ink-soft">پرداخت‌شده</span>
              <span className="text-goose">{formatMoney(invoice.paid)}</span>
            </p>
            <p className="flex w-full max-w-xs justify-between">
              <span className="text-ink-soft">مانده</span>
              <span className={invoice.balance > 0 ? "text-amber-700" : "text-goose"}>
                {formatMoney(invoice.balance)}
              </span>
            </p>
          </div>

          {invoice.note && (
            <p className="mt-4 rounded-xl bg-cream/70 px-3 py-2 text-[0.76rem] leading-6 text-ink-soft">
              {invoice.note}
            </p>
          )}

          <p className="mt-6 border-t border-plum/10 pt-3 text-[0.68rem] text-ink-soft/60">
            این فاکتور با سامانهٔ آرشیو قنادی دی صادر شده است. مبالغ به تومان است.
          </p>
        </section>

        <div className="no-print space-y-5">
          <section className="rounded-3xl border border-plum/10 bg-lilac-soft/40 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">وضعیت پرداخت</h2>
            <p className="mt-2 text-[0.8rem] text-ink-soft">
              مبلغ فاکتور {formatMoney(invoice.total)} — دریافتی {formatMoney(invoice.paid)} —
              مانده {formatMoney(invoice.balance)}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/70">
              <div
                className="h-full rounded-full bg-goose"
                style={{
                  width: `${invoice.total > 0 ? Math.min(100, (invoice.paid / invoice.total) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="mt-4">
              <InvoiceActions
                invoiceId={invoice.id}
                remaining={invoice.balance}
                today={todayIso()}
                canCancel={invoice.status !== "canceled"}
                canDelete={invoice.status === "draft"}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">دریافت‌های این فاکتور</h2>
            {payments.length === 0 ? (
              <p className="mt-3 text-[0.78rem] text-ink-soft">هنوز پرداختی ثبت نشده است.</p>
            ) : (
              <ul className="mt-3 divide-y divide-plum/6 text-[0.78rem]">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-ink-soft">
                      {formatFaDate(payment.paidAt)} —{" "}
                      {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                    </span>
                    <span className="font-medium text-ink">{formatMoney(payment.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
