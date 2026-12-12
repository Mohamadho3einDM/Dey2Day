import type { Expense, Invoice } from "./types";
import {
  EXPENSE_SOURCE_LABELS,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "./utils";
import { faNumber, formatFaDate } from "@/lib/format";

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

function moneyText(value: number): string {
  return faNumber(Number(value) || 0);
}

function yesNo(value: boolean | number): string {
  return value ? "بله" : "خیر";
}

export const EXPENSE_EXPORT_COLUMNS: ExportColumn<Expense>[] = [
  { key: "title", label: "عنوان هزینه", width: 2.2, text: (r) => r.title, raw: (r) => r.title },
  { key: "category", label: "دسته", width: 1.4, text: (r) => r.category, raw: (r) => r.category },
  { key: "amount", label: "مبلغ (تومان)", width: 1.5, text: (r) => moneyText(r.amount), raw: (r) => r.amount },
  { key: "quantity", label: "تعداد", width: 0.9, text: (r) => faNumber(r.quantity), raw: (r) => r.quantity },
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
    text: (r) => EXPENSE_SOURCE_LABELS[r.sourceAccount] ?? "",
    raw: (r) => EXPENSE_SOURCE_LABELS[r.sourceAccount] ?? "",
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
  { key: "createdAt", label: "تاریخ ثبت", width: 1.6, text: (r) => r.createdAt, raw: (r) => r.createdAt },
];

export const INVOICE_EXPORT_COLUMNS: ExportColumn<Invoice>[] = [
  { key: "number", label: "شماره فاکتور", width: 1.1, text: (r) => faNumber(r.number), raw: (r) => r.number },
  { key: "customerName", label: "نام مشتری", width: 1.8, text: (r) => r.customerName, raw: (r) => r.customerName },
  { key: "customerCode", label: "کد مشتری", width: 1.1, text: (r) => r.customerCode, raw: (r) => r.customerCode },
  { key: "customerPhone", label: "تلفن مشتری", width: 1.3, text: (r) => r.customerPhone, raw: (r) => r.customerPhone },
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
  { key: "note", label: "توضیحات", width: 2, text: (r) => r.note, raw: (r) => r.note },
  {
    key: "itemsCount",
    label: "تعداد اقلام",
    width: 1,
    text: (r) => faNumber(r.items.length),
    raw: (r) => r.items.length,
  },
  {
    key: "itemsText",
    label: "اقلام فاکتور",
    width: 3,
    text: (r) =>
      r.items
        .map(
          (item) =>
            `${item.title} — ${faNumber(item.quantity)} ${item.unit} × ${moneyText(item.unitPrice)} = ${moneyText(item.lineTotal)}`,
        )
        .join("؛ "),
    raw: (r) =>
      r.items
        .map(
          (item) =>
            `${item.title} — ${faNumber(item.quantity)} ${item.unit} × ${moneyText(item.unitPrice)} = ${moneyText(item.lineTotal)}`,
        )
        .join("؛ "),
  },
  { key: "createdByName", label: "ثبت‌کننده", width: 1.2, text: (r) => r.createdByName, raw: (r) => r.createdByName },
  { key: "createdAt", label: "تاریخ ثبت", width: 1.6, text: (r) => r.createdAt, raw: (r) => r.createdAt },
  { key: "updatedAt", label: "آخرین ویرایش", width: 1.6, text: (r) => r.updatedAt, raw: (r) => r.updatedAt },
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
