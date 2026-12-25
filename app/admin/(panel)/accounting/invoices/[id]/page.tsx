import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceActions } from "@/components/admin/accounting/invoice-actions";
import { InvoiceDocument } from "@/components/admin/accounting/invoice-document";
import { InvoicePrintStyles } from "@/components/admin/accounting/invoice-print-styles";
import { PrintButton } from "@/components/admin/accounting/print-button";
import { faNumber, formatFaDate } from "@/lib/format";
import { requirePage } from "@/lib/admin-access";
import { getInvoice } from "@/lib/accounting/invoices";
import { getInvoiceTemplate } from "@/lib/accounting/invoice-template-store";
import { INVOICE_TYPE_LABELS } from "@/lib/accounting/invoice-types";
import { listPayments } from "@/lib/accounting/payments";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONES,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  todayIso,
} from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  const session = await requirePage("invoices");
  const { id } = await params;
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  const [payments, cards, template] = await Promise.all([
    listPayments({ invoiceId: id, limit: 50 }),
    listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    getInvoiceTemplate(invoice.type),
  ]);

  return (
    <div className="mx-auto min-w-0 max-w-5xl">
      <InvoicePrintStyles />

      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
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
            {invoice.customerName}
            {invoice.customerCode ? ` (${invoice.customerCode})` : ""} —{" "}
            {formatFaDate(invoice.issueDate)}
          </p>
          <p className="mt-1 text-[0.72rem] text-ink-soft/80">
            نوع فاکتور: {INVOICE_TYPE_LABELS[invoice.type]} — ثبت‌کننده: {invoice.createdByName || "—"}
          </p>
          {(invoice.deliveryDate || invoice.deliveryTime) && (
            <p className="mt-1 text-[0.72rem] text-ink-soft/80">
              تحویل: {invoice.deliveryDate ? formatFaDate(invoice.deliveryDate) : "—"}
              {invoice.deliveryTime ? ` — ساعت ${invoice.deliveryTime}` : ""}
            </p>
          )}
          {invoice.recipientName && (
            <p className="mt-1 text-[0.72rem] text-ink-soft/80">
              تحویل‌گیرنده: {invoice.recipientName}
              {invoice.recipientPhone ? ` — ${invoice.recipientPhone}` : ""}
            </p>
          )}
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

      <div className="mt-6 grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="print-area min-w-0">
          <InvoiceDocument invoice={invoice} template={template} />
        </div>

        <div className="no-print min-w-0 space-y-5">
          <section className="rounded-3xl border border-plum/10 bg-lilac-soft/40 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">وضعیت پرداخت</h2>
            <p className="mt-2 text-[0.8rem] leading-6 text-ink-soft">
              مبلغ فاکتور {formatMoney(invoice.total)} — دریافتی {formatMoney(invoice.paid)} —
              مانده {formatMoney(invoice.balance)}
              {invoice.carryPrevious && invoice.previousBalance > 0 && (
                <span className="block text-[0.7rem] text-ink-soft/80">
                  بدهی باقی‌ماندهٔ قبلی: {formatMoney(invoice.previousBalance)} — با این فاکتور
                  تسویه می‌شود.
                </span>
              )}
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
                status={invoice.status}
                remaining={
                  invoice.balance +
                  (invoice.carryPrevious ? Math.max(0, invoice.previousBalance) : 0)
                }
                today={todayIso()}
                cards={cards}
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
                {payments.map((payment) => {
                  const share =
                    payment.allocations.find((row) => row.invoiceId === invoice.id)?.amount ??
                    payment.amount;
                  return (
                  <li key={payment.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-ink-soft">
                      {formatFaDate(payment.paidAt)} —{" "}
                      {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                      {payment.method === "cheque" && payment.chequeNumber && (
                        <span className="block text-[0.68rem] text-ink-soft/70">
                          {`شماره چک ${payment.chequeNumber} — ${payment.chequeBank} — ${payment.chequeOwner}`}
                          {payment.chequeDate
                            ? ` — تاریخ چک ${formatFaDate(payment.chequeDate)}`
                            : ""}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-medium text-ink">
                      {formatMoney(share)}
                    </span>
                  </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
