import { faNumber, formatFaDate } from "@/lib/format";
import type { Invoice } from "@/lib/accounting/types";
import { formatMoney, formatQuantity } from "@/lib/accounting/utils";

/**
 * The printed invoice. It has one layout for the screen and the printer:
 * no fixed table width, so a narrow admin panel never pushes it aside.
 */
export function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  return (
    <article className="invoice-sheet min-w-0 rounded-3xl border border-plum/10 bg-white p-5 text-ink sm:p-7">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-plum/10 pb-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dey-logo-256.webp"
            alt="لوگوی قنادی دی"
            width={64}
            height={64}
            className="h-14 w-14 shrink-0 rounded-full object-cover sm:h-16 sm:w-16"
          />
          <div>
            <p className="font-display text-xl text-plum-deep">
              Dey<span className="text-lilac">2</span>day
            </p>
            <p className="mt-1 text-[0.72rem] text-ink-soft">قنادی دی — آرشیو و کارگاه</p>
            <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">مازندران، تنکابن</p>
          </div>
        </div>
        <div className="text-start sm:text-end">
          <p className="text-[0.7rem] text-ink-soft">فاکتور فروش</p>
          <p className="mt-1 font-display text-lg leading-tight text-plum-deep">
            شمارهٔ {faNumber(invoice.number)}
          </p>
          <p className="mt-1 text-[0.72rem] text-ink-soft">{formatFaDate(invoice.issueDate)}</p>
        </div>
      </header>

      <section className="grid gap-2 py-4 text-[0.78rem] sm:grid-cols-2">
        <p className="min-w-0">
          <span className="text-ink-soft">خریدار: </span>
          <span className="font-medium text-ink">{invoice.customerName}</span>
        </p>
        <p className="min-w-0">
          <span className="text-ink-soft">کد مشتری: </span>
          <span className="font-medium text-ink" dir="ltr">
            {invoice.customerCode || "—"}
          </span>
        </p>
        <p className="min-w-0">
          <span className="text-ink-soft">تماس: </span>
          <span className="text-ink" dir="ltr">
            {invoice.customerPhone || "—"}
          </span>
        </p>
        <p className="min-w-0">
          <span className="text-ink-soft">وضعیت: </span>
          <span className="text-ink">
            {invoice.status === "canceled" ? "لغوشده" : invoice.balance > 0 ? "دارای مانده" : "تسویه‌شده"}
          </span>
        </p>
      </section>

      <table className="invoice-table w-full table-fixed border-collapse text-[0.76rem]">
        <colgroup>
          <col style={{ width: "6%" }} />
          <col style={{ width: "38%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "17%" }} />
          <col style={{ width: "11%" }} />
          <col style={{ width: "16%" }} />
        </colgroup>
        <thead>
          <tr className="border-y border-plum/10 text-[0.66rem] text-ink-soft/70">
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
            <tr key={item.id} className="align-top">
              <td className="py-2.5 text-ink-soft">{faNumber(index + 1)}</td>
              <td className="break-words py-2.5 pe-2 text-ink">
                {item.title}
                <span className="text-[0.66rem] text-ink-soft/70"> ({item.unit})</span>
              </td>
              <td className="whitespace-nowrap py-2.5 text-ink-soft">
                {formatQuantity(item.quantity)}
              </td>
              <td className="whitespace-nowrap py-2.5 text-ink-soft">{faNumber(item.unitPrice)}</td>
              <td className="whitespace-nowrap py-2.5 text-ink-soft">
                {item.discount > 0 ? faNumber(item.discount) : "—"}
              </td>
              <td className="whitespace-nowrap py-2.5 text-end font-medium text-ink">
                {faNumber(item.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex flex-col gap-1.5 border-t border-plum/10 pt-4 text-[0.82rem]">
        <dl className="ms-auto w-full max-w-xs space-y-1.5">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">جمع اقلام</dt>
            <dd className="whitespace-nowrap">{formatMoney(invoice.subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">تخفیف</dt>
            <dd className="whitespace-nowrap">{formatMoney(invoice.discount)}</dd>
          </div>
          {invoice.tax > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">مالیات (۱۰٪)</dt>
              <dd className="whitespace-nowrap">{formatMoney(invoice.tax)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-plum/10 pt-1.5 font-semibold text-plum-deep">
            <dt>مبلغ نهایی</dt>
            <dd className="whitespace-nowrap">{formatMoney(invoice.total)}</dd>
          </div>
          {invoice.previousBalance !== 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">
                {invoice.previousBalance > 0
                  ? invoice.carryPrevious
                    ? "بدهی باقی‌مانده (با این فاکتور)"
                    : "بدهی باقی‌مانده (از فاکتورهای قبل)"
                  : "بستانکاری باقی‌مانده"}
              </dt>
              <dd
                className={`whitespace-nowrap ${
                  invoice.previousBalance > 0 ? "text-amber-700" : "text-goose"
                }`}
              >
                {formatMoney(Math.abs(invoice.previousBalance))}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">پرداخت‌شده</dt>
            <dd className="whitespace-nowrap text-goose">{formatMoney(invoice.paid)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">مانده</dt>
            <dd className={`whitespace-nowrap ${invoice.balance > 0 ? "text-amber-700" : "text-goose"}`}>
              {formatMoney(invoice.balance)}
            </dd>
          </div>
          {invoice.previousBalance !== 0 && (
            <div className="flex justify-between gap-4 border-t border-plum/10 pt-1.5 font-semibold text-plum-deep">
              <dt>مانده کل حساب</dt>
              <dd className={`whitespace-nowrap ${invoice.previousBalance + invoice.balance > 0 ? "text-amber-700" : "text-goose"}`}>
                {formatMoney(Math.abs(invoice.previousBalance + invoice.balance))}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {invoice.note && (
        <p className="mt-4 rounded-xl bg-cream/70 px-3 py-2 text-[0.76rem] leading-6 text-ink-soft">
          {invoice.note}
        </p>
      )}

      <p className="mt-6 border-t border-plum/10 pt-3 text-[0.68rem] text-ink-soft/60">
        این فاکتور با سامانهٔ آرشیو قنادی دی صادر شده است. مبالغ به تومان است.
      </p>
    </article>
  );
}
