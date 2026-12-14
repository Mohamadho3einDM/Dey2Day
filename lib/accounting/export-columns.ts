import type { CardTransaction, Expense, Invoice, Payment } from "./types";
import {
  CUSTOMER_KIND_LABELS,
  EXPENSE_SOURCE_LABELS,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "./utils";
import { faNumber, formatFaDate, formatFaDateTime } from "@/lib/format";

/** One column the user can include in an Excel or PDF export. */
export interface ExportColumn<T> {
  key: string;
  label: string;
  /** Width for the PDF layout and the Excel letter. */
  width: number;
  /** Formatted display text, for example a Jalali date or a Persian amount. */
  text: (row: T) => string;
  /** Raw value for Excel; a number stays a number so Excel can sum it. */
  raw: (row: T) => string | number;
}

function dateText(value: string | null | undefined): string {
  return value ? formatFaDate(value) : "";
}

function dateTimeText(value: string | null | undefined): string {
  return formatFaDateTime(value);
}

function moneyText(value: number): string {
  return faNumber(Number(value) || 0);
}

function yesNo(value: boolean | number): string {
  return value ? "بله" : "خیر";
}

/**
 * Report note for an invoice.
 * Invoices made from an order keep the order note the customer wrote at
 * order time; the invoice note of such an invoice only said «از سفارش
 * شمارهٔ N — تعداد × کالا» and must never be shown as the note.
 */
function invoiceNote(r: Invoice): string {
  if (r.orderNumber !== null && r.orderNumber !== undefined) {
    return r.orderNote ?? "";
  }
  return r.note ?? "";
}

function paymentMethod(p: Payment): string {
  return PAYMENT_METHOD_LABELS[p.method] ?? p.method ?? "";
}

function paymentCheque(p: Payment): string {
  if (p.method !== "cheque") return "";
  const parts = [
    p.chequeNumber ? `شماره چک: ${p.chequeNumber}` : "",
    p.chequeBank ? `بانک: ${p.chequeBank}` : "",
    p.chequeOwner ? `صاحب چک: ${p.chequeOwner}` : "",
    p.chequeNationalId ? `کد ملی: ${p.chequeNationalId}` : "",
    p.chequeDate ? `تاریخ چک: ${formatFaDate(p.chequeDate)}` : "",
  ].filter(Boolean);
  return parts.join(" - ");
}

function paymentTransfer(p: Payment): string {
  if (p.method !== "transfer") return "";
  const parts = [
    p.transferCard ? `کارت مقصد: ${p.transferCard}` : "",
    p.transferTracking ? `کد پیگیری: ${p.transferTracking}` : "",
  ].filter(Boolean);
  return parts.join(" - ");
}

function joinPayments(r: Invoice, pick: (p: Payment) => string): string {
  return (r.payments ?? [])
    .map((p) => pick(p))
    .filter(Boolean)
    .join("؛ ");
}

export const EXPENSE_EXPORT_COLUMNS: ExportColumn<Expense>[] = [
    { key: "title", label: "عنوان هزینه", width: 2.2, text: (r) => r.title, raw: (r) => r.title },
  { key: "brand", label: "برند", width: 1.4, text: (r) => r.brand ?? "", raw: (r) => r.brand ?? "" },
  { key: "shopName", label: "نام فروشگاه", width: 1.6, text: (r) => r.shopName ?? "", raw: (r) => r.shopName ?? "" },
  { key: "category", label: "دسته", width: 1.4, text: (r) => r.category, raw: (r) => r.category },
  { key: "amount", label: "مبلغ (تومان)", width: 1.5, text: (r) => moneyText(r.amount), raw: (r) => r.amount },
  { key: "quantity", label: "تعداد", width: 0.9, text: (r) => faNumber(r.quantity), raw: (r) => r.quantity },
  { key: "weightNote", label: "وزن", width: 1.1, text: (r) => r.weightNote ?? "", raw: (r) => r.weightNote ?? "" },
  { key: "spentAt", label: "تاریخ هزینه", width: 1.3, text: (r) => dateText(r.spentAt), raw: (r) => dateText(r.spentAt) },
  {
    key: "method",
    label: "روش پرداخت",
    width: 1.2,
    text: (r) => PAYMENT_METHOD_LABELS[r.method] ?? r.method,
    raw: (r) => PAYMENT_METHOD_LABELS[r.method] ?? r.method,
  },
  {
    key: "sourceAccount",
    label: "کارت مبدا",
    width: 1.3,
    text: (r) => r.sourceCardName || EXPENSE_SOURCE_LABELS[r.sourceAccount] || "",
    raw: (r) => r.sourceCardName || EXPENSE_SOURCE_LABELS[r.sourceAccount] || "",
  },
  { key: "chequeNumber", label: "شماره چک", width: 1.5, text: (r) => r.chequeNumber, raw: (r) => r.chequeNumber },
  { key: "chequeBank", label: "بانک صادرکننده چک", width: 1.5, text: (r) => r.chequeBank, raw: (r) => r.chequeBank },
  { key: "chequeOwner", label: "نام صاحب چک", width: 1.6, text: (r) => r.chequeOwner, raw: (r) => r.chequeOwner },
  {
    key: "chequeNationalId",
    label: "کد ملی صاحب چک",
    width: 1.3,
    text: (r) => r.chequeNationalId,
    raw: (r) => r.chequeNationalId,
  },
  {
    key: "chequeDate",
    label: "تاریخ چک",
    width: 1.3,
    text: (r) => dateText(r.chequeDate),
    raw: (r) => dateText(r.chequeDate),
  },
  {
    key: "transferCardTo",
    label: "شماره کارت مقصد",
    width: 1.5,
    text: (r) => r.transferCardTo,
    raw: (r) => r.transferCardTo,
  },
  { key: "attachmentName", label: "نام فایل پیوست", width: 1.5, text: (r) => r.attachmentName, raw: (r) => r.attachmentName },
  { key: "attachmentUrl", label: "پیوست", width: 1.5, text: (r) => r.attachmentUrl, raw: (r) => r.attachmentUrl },
  { key: "note", label: "توضیحات", width: 2, text: (r) => r.note, raw: (r) => r.note },
  { key: "createdByName", label: "ثبت‌کننده", width: 1.2, text: (r) => r.createdByName, raw: (r) => r.createdByName },
  { key: "createdAt", label: "تاریخ ثبت", width: 1.6, text: (r) => dateTimeText(r.createdAt), raw: (r) => dateTimeText(r.createdAt) },
];

export const INVOICE_EXPORT_COLUMNS: ExportColumn<Invoice>[] = [
  { key: "number", label: "شماره فاکتور", width: 1.1, text: (r) => faNumber(r.number), raw: (r) => r.number },
  { key: "customerName", label: "نام مشتری", width: 1.8, text: (r) => r.customerName, raw: (r) => r.customerName },
  { key: "customerCode", label: "کد مشتری", width: 1.1, text: (r) => r.customerCode, raw: (r) => r.customerCode },
  { key: "customerKind", label: "نوع مشتری", width: 1.1, text: (r) => CUSTOMER_KIND_LABELS[r.customerKind] ?? r.customerKind ?? "", raw: (r) => CUSTOMER_KIND_LABELS[r.customerKind] ?? r.customerKind ?? "" },
  { key: "customerPhone", label: "تلفن مشتری", width: 1.3, text: (r) => r.customerPhone, raw: (r) => r.customerPhone },
  { key: "customerPhone2", label: "تلفن دوم مشتری", width: 1.3, text: (r) => r.customerPhone2 ?? "", raw: (r) => r.customerPhone2 ?? "" },
  { key: "customerAddress", label: "آدرس مشتری", width: 2.2, text: (r) => r.customerAddress ?? "", raw: (r) => r.customerAddress ?? "" },
  {
    key: "issueDate",
    label: "تاریخ صدور",
    width: 1.3,
    text: (r) => dateText(r.issueDate),
    raw: (r) => dateText(r.issueDate),
  },
  {
    key: "status",
    label: "وضعیت",
    width: 1.2,
    text: (r) => INVOICE_STATUS_LABELS[r.status] ?? r.status,
    raw: (r) => INVOICE_STATUS_LABELS[r.status] ?? r.status,
  },
  { key: "subtotal", label: "جمع اقلام (تومان)", width: 1.5, text: (r) => moneyText(r.subtotal), raw: (r) => r.subtotal },
  { key: "discount", label: "تخفیف (تومان)", width: 1.3, text: (r) => moneyText(r.discount), raw: (r) => r.discount },
  { key: "tax", label: "مالیات (تومان)", width: 1.3, text: (r) => moneyText(r.tax), raw: (r) => r.tax },
  { key: "total", label: "مبلغ کل (تومان)", width: 1.5, text: (r) => moneyText(r.total), raw: (r) => r.total },
  { key: "paid", label: "پرداخت‌شده (تومان)", width: 1.5, text: (r) => moneyText(r.paid), raw: (r) => r.paid },
  { key: "balance", label: "مانده (تومان)", width: 1.4, text: (r) => moneyText(r.balance), raw: (r) => r.balance },
  {
    key: "previousBalance",
    label: "مانده قبلی مشتری (تومان)",
    width: 1.6,
    text: (r) => moneyText(r.previousBalance),
    raw: (r) => r.previousBalance,
  },
  {
    key: "carryPrevious",
    label: "اضافه شدن مانده قبلی",
    width: 1.4,
    text: (r) => yesNo(r.carryPrevious),
    raw: (r) => yesNo(r.carryPrevious),
  },
  { key: "note", label: "توضیحات", width: 2, text: (r) => invoiceNote(r), raw: (r) => invoiceNote(r) },
  {
    key: "itemsCount",
    label: "تعداد اقلام",
    width: 1,
    text: (r) => faNumber(r.items.length),
    raw: (r) => r.items.length,
  },
  {
    key: "paymentMethod",
    label: "روش پرداخت",
    width: 1.4,
    text: (r) => joinPayments(r, (p) => paymentMethod(p)),
    raw: (r) => joinPayments(r, (p) => paymentMethod(p)),
  },
  {
    key: "paymentCheque",
    label: "جزئیات چک",
    width: 2.6,
    text: (r) => joinPayments(r, (p) => paymentCheque(p)),
    raw: (r) => joinPayments(r, (p) => paymentCheque(p)),
  },
  {
    key: "paymentTransfer",
    label: "جزئیات کارت به کارت",
    width: 2.2,
    text: (r) => joinPayments(r, (p) => paymentTransfer(p)),
    raw: (r) => joinPayments(r, (p) => paymentTransfer(p)),
  },
  {
    key: "paymentsText",
    label: "پرداخت‌ها",
    width: 2.6,
    text: (r) =>
      (r.payments ?? [])
        .map((p) => `${paymentMethod(p)}: ${moneyText(p.amount)} تومان${p.paidAt ? ` (${dateText(p.paidAt)})` : ""}`)
        .join("؛ "),
    raw: (r) =>
      (r.payments ?? [])
        .map((p) => `${paymentMethod(p)}: ${moneyText(p.amount)} تومان${p.paidAt ? ` (${dateText(p.paidAt)})` : ""}`)
        .join("؛ "),
  },
  { key: "orderTitle", label: "عنوان سفارش", width: 1.8, text: (r) => r.orderTitle ?? "", raw: (r) => r.orderTitle ?? "" },
  { key: "orderCakeText", label: "متن روی کیک", width: 1.8, text: (r) => r.orderCakeText ?? "", raw: (r) => r.orderCakeText ?? "" },
  {
    key: "orderDeliveryDate",
    label: "تاریخ تحویل سفارش",
    width: 1.3,
    text: (r) => dateText(r.orderDeliveryDate),
    raw: (r) => dateText(r.orderDeliveryDate),
  },
  { key: "orderDeliveryTime", label: "ساعت تحویل سفارش", width: 1.2, text: (r) => r.orderDeliveryTime ?? "", raw: (r) => r.orderDeliveryTime ?? "" },
  { key: "recipientName", label: "تحویل‌گیرنده", width: 1.6, text: (r) => r.recipientName ?? "", raw: (r) => r.recipientName ?? "" },
  { key: "recipientPhone", label: "تلفن تحویل‌گیرنده", width: 1.3, text: (r) => r.recipientPhone ?? "", raw: (r) => r.recipientPhone ?? "" },
  { key: "createdByName", label: "ثبت‌کننده", width: 1.2, text: (r) => r.createdByName, raw: (r) => r.createdByName },
  { key: "createdAt", label: "تاریخ ثبت", width: 1.6, text: (r) => dateTimeText(r.createdAt), raw: (r) => dateTimeText(r.createdAt) },
  { key: "updatedAt", label: "آخرین ویرایش", width: 1.6, text: (r) => dateTimeText(r.updatedAt), raw: (r) => dateTimeText(r.updatedAt) },
];

export const CARD_TRANSACTION_EXPORT_COLUMNS: ExportColumn<CardTransaction>[] = [
  { key: "date", label: "تاریخ", width: 1.3, text: (r) => dateText(r.date), raw: (r) => dateText(r.date) },
  {
    key: "direction",
    label: "نوع تراکنش",
    width: 1.2,
    text: (r) => (r.direction === "in" ? "واریز" : "برداشت"),
    raw: (r) => (r.direction === "in" ? "واریز" : "برداشت"),
  },
  {
    key: "kind",
    label: "منشأ تراکنش",
    width: 1.6,
    text: (r) =>
      r.kind === "expense"
        ? "هزینه"
        : r.kind === "payment"
          ? "دریافت فاکتور"
          : r.kind === "manual"
            ? "واریز دستی"
            : "موجودی افتتاحیه",
    raw: (r) =>
      r.kind === "expense"
        ? "هزینه"
        : r.kind === "payment"
          ? "دریافت فاکتور"
          : r.kind === "manual"
            ? "واریز دستی"
            : "موجودی افتتاحیه",
  },
  { key: "title", label: "عنوان", width: 2.2, text: (r) => r.title, raw: (r) => r.title },
  { key: "refLabel", label: "مربوط به", width: 1.8, text: (r) => r.refLabel, raw: (r) => r.refLabel },
  { key: "amount", label: "مبلغ (تومان)", width: 1.5, text: (r) => moneyText(r.amount), raw: (r) => r.amount },
  { key: "signedAmount", label: "گردش خالص (تومان)", width: 1.6, text: (r) => moneyText(r.signedAmount), raw: (r) => r.signedAmount },
  {
    key: "method",
    label: "روش",
    width: 1.2,
    text: (r) => PAYMENT_METHOD_LABELS[r.method] ?? r.method ?? "",
    raw: (r) => PAYMENT_METHOD_LABELS[r.method] ?? r.method ?? "",
  },
  { key: "note", label: "توضیحات", width: 2, text: (r) => r.note, raw: (r) => r.note },
  { key: "createdByName", label: "ثبت‌کننده", width: 1.2, text: (r) => r.createdByName, raw: (r) => r.createdByName },
  { key: "cardName", label: "کارت", width: 1.4, text: (r) => r.cardName, raw: (r) => r.cardName },
];

/** Picks columns the client asked for; an empty request means all columns. */
export function pickColumns<T>(
  all: ExportColumn<T>[],
  keys: string[],
): ExportColumn<T>[] {
  if (!keys.length) return all;
  const wanted = new Set(keys);
  const picked = all.filter((column) => wanted.has(column.key));
  return picked.length ? picked : all;
}
