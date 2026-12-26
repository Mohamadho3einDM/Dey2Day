import type { CSSProperties, ReactNode } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import {
  DEFAULT_INVOICE_TEMPLATE,
  applyInvoiceTokens,
  type InvoiceBlockId,
  type InvoiceLayer,
  type InvoiceTemplate,
} from "@/lib/accounting/invoice-template";
import type { Invoice } from "@/lib/accounting/types";
import { formatMoney, formatQuantity } from "@/lib/accounting/utils";
import {
  INVOICE_FIELD_GROUP_LABELS,
  INVOICE_TYPE_LABELS,
  filledInvoiceFields,
  normalizeInvoiceType,
} from "@/lib/accounting/invoice-types";

interface InvoiceDocumentProps {
  invoice: Invoice;
  /** Owner's layout from the panel; the built-in look is used when missing. */
  template?: InvoiceTemplate;
}

/**
 * The printed invoice. It has one layout for the screen and the printer and
 * follows the template saved in the panel: texts, block order and the custom
 * layers drawn on top of the sheet. No fixed table width, so a narrow admin
 * panel never pushes it aside.
 */
export function InvoiceDocument({ invoice, template = DEFAULT_INVOICE_TEMPLATE }: InvoiceDocumentProps) {
  const t = template;
  const centered = t.headerLayout === "center";
  const typeId = normalizeInvoiceType(invoice.type);
  const typeFields = filledInvoiceFields(typeId, invoice.details ?? {});

  const header = (
    <header
      className={`border-b border-plum/10 pb-4 ${
        centered ? "flex flex-col items-center gap-3 text-center" : "flex flex-wrap items-start justify-between gap-4"
      }`}
    >
      <div className={`flex items-center gap-3 ${centered ? "flex-col" : ""}`}>
        {t.showLogo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={t.logoUrl}
            alt={`لوگوی ${t.businessName}`}
            width={64}
            height={64}
            className="h-14 w-14 shrink-0 rounded-full object-cover sm:h-16 sm:w-16"
          />
        )}
        <div>
          <p className="font-display text-xl text-plum-deep">{t.businessName}</p>
          {t.businessTagline && (
            <p className="mt-1 text-[0.72rem] text-ink-soft">{t.businessTagline}</p>
          )}
          {t.businessLocation && (
            <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">{t.businessLocation}</p>
          )}
        </div>
      </div>
      <div className={centered ? "text-center" : "text-start sm:text-end"}>
        <p className="text-[0.7rem] text-ink-soft">{t.docTitle}</p>
        <p className="mt-1 font-display text-lg leading-tight text-plum-deep">
          شمارهٔ {faNumber(invoice.number)}
        </p>
        <p className="mt-1 text-[0.72rem] text-ink-soft">{formatFaDate(invoice.issueDate)}</p>
      </div>
    </header>
  );

  const meta = (
    <section className="grid gap-2 py-4 text-[0.78rem] sm:grid-cols-2">
      <p className="min-w-0 sm:col-span-2">
        <span className="text-ink-soft">نوع فاکتور: </span>
        <span className="font-medium text-ink">{INVOICE_TYPE_LABELS[typeId]}</span>
      </p>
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
      {(invoice.deliveryDate || invoice.deliveryTime) && (
        <p className="min-w-0 sm:col-span-2">
          <span className="text-ink-soft">تحویل: </span>
          <span className="text-ink">
            {invoice.deliveryDate ? formatFaDate(invoice.deliveryDate) : "—"}
            {invoice.deliveryTime ? ` — ساعت ${invoice.deliveryTime}` : ""}
          </span>
        </p>
      )}
      {invoice.recipientName && (
        <p className="min-w-0 sm:col-span-2">
          <span className="text-ink-soft">تحویل‌گیرنده: </span>
          <span className="text-ink">
            {invoice.recipientName}
            {invoice.recipientPhone ? ` — ${invoice.recipientPhone}` : ""}
          </span>
        </p>
      )}
    </section>
  );

  const parties = typeFields.length > 0 ? (
    <section className="grid gap-3 border-t border-plum/10 py-4 text-[0.76rem] sm:grid-cols-2">
      {(["buyer", "seller", "extra"] as const).map((group) => {
        const rows = typeFields.filter((field) => field.group === group);
        if (rows.length === 0) return null;
        return (
          <div key={group} className={group === "extra" ? "sm:col-span-2" : "min-w-0"}>
            <p className="text-[0.68rem] font-semibold text-plum/70">
              {INVOICE_FIELD_GROUP_LABELS[group]}
            </p>
            <dl className="mt-1.5 space-y-1.5">
              {rows.map((row) => (
                <div key={row.label} className="flex gap-2">
                  <dt className="shrink-0 text-ink-soft">{row.label}:</dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words font-medium text-ink">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
    </section>
  ) : null;

  const items = (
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
              {(item.layers > 0 || item.flavor || item.weightGrams > 0) && (
                <span className="block text-[0.66rem] text-ink-soft/70">
                  {[
                    item.layers > 0 ? `${faNumber(item.layers)} طبقه` : "",
                    item.flavor,
                    item.weightGrams > 0 ? `${faNumber(item.weightGrams)} گرم` : "",
                  ]
                    .filter(Boolean)
                    .join("، ")}
                </span>
              )}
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
  );

  const totals = (
    <div className="mt-4 flex flex-col gap-1.5 border-t border-plum/10 pt-4 text-[0.82rem]">
      <dl className="ms-auto w-full max-w-xs space-y-1.5">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-soft">جمع فاکتور</dt>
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
  );

  const note = invoice.note ? (
    <p className="mt-4 rounded-xl bg-cream/70 px-3 py-2 text-[0.76rem] leading-6 text-ink-soft">
      {invoice.note}
    </p>
  ) : null;

  const footer = t.footerText ? (
    <p className="mt-6 border-t border-plum/10 pt-3 text-[0.68rem] text-ink-soft/60">
      {t.footerText}
    </p>
  ) : null;

  const blocks: Record<InvoiceBlockId, ReactNode> = { header, meta, parties, items, totals, note, footer };

  return (
    <div className="invoice-sheet-wrap min-w-0">
      <article className="invoice-sheet relative min-w-0 rounded-3xl border border-plum/10 bg-white p-5 text-ink sm:p-7">
        {t.blocks
          .filter((block) => block.visible)
          .map((block) => (
            <div key={block.id} className="contents">
              {blocks[block.id]}
            </div>
          ))}

        {t.layers.map((layer, index) => (
          <InvoiceLayerView key={layer.id} layer={layer} invoice={invoice} index={index} />
        ))}
      </article>
    </div>
  );
}

function InvoiceLayerView({
  layer,
  invoice,
  index,
}: {
  layer: InvoiceLayer;
  invoice: Invoice;
  index: number;
}) {
  const base: CSSProperties = {
    position: "absolute",
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.w}%`,
    transform: layer.rotate ? `rotate(${layer.rotate}deg)` : undefined,
    opacity: layer.opacity / 100,
    zIndex: 20 + index,
    pointerEvents: "none",
  };
  // A print-only layer is hidden on the screen and comes back on paper.
  const printOnly = layer.printOnly ? "hidden print:block" : undefined;

  if (layer.type === "text") {
    return (
      <div
        className={`whitespace-pre-wrap leading-relaxed ${printOnly ?? ""}`}
        style={{
          ...base,
          color: layer.color,
          fontSize: `${layer.fontSize}pt`,
          fontWeight: layer.bold ? 700 : 400,
          textAlign: layer.align,
          background: layer.background === "#ffffff" ? undefined : layer.background,
        }}
      >
        {applyInvoiceTokens(layer.text, invoice)}
      </div>
    );
  }

  if (layer.type === "image") {
    if (!layer.src) return null;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={layer.src}
        alt={layer.name}
        className={printOnly}
        style={{
          ...base,
          height: layer.h > 0 ? `${layer.h}%` : undefined,
          objectFit: "contain",
        }}
      />
    );
  }

  if (layer.type === "line") {
    return (
      <div
        className={printOnly}
        style={{
          ...base,
          height: 0,
          borderTop: `${layer.borderWidth || 1}px solid ${layer.color}`,
        }}
      />
    );
  }

  return (
    <div
      className={printOnly}
      style={{
        ...base,
        height: `${layer.h}%`,
        background: layer.background,
        border: layer.borderWidth > 0 ? `${layer.borderWidth}px solid ${layer.borderColor}` : undefined,
        borderRadius: layer.radius || undefined,
      }}
    />
  );
}
