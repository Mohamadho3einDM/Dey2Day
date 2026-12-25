/**
 * Kinds of printed invoice the panel can issue.
 *
 * Each kind has its own tax rule and its own extra fields (buyer and seller
 * details, or fields that only make sense for that kind). The form, the
 * storage and the printed copy all read these definitions, so a field is
 * added in one place only.
 *
 * Kept free of database imports so the browser form can share it.
 */

export type InvoiceTypeId =
  | "official"
  | "unofficial"
  | "wholesale"
  | "retail"
  | "gift"
  | "organizational"
  | "store"
  | "international"
  | "intercity"
  | "test";

/** Whether the 10 percent tax is always on, always off, or the user's choice. */
export type InvoiceTaxMode = "required" | "none" | "optional";

export type InvoiceFieldGroup = "buyer" | "seller" | "extra";

export interface InvoiceFieldDef {
  id: string;
  label: string;
  placeholder?: string;
  group: InvoiceFieldGroup;
  kind?: "text" | "textarea";
  maxLength?: number;
}

export interface InvoiceTypeDef {
  id: InvoiceTypeId;
  label: string;
  description: string;
  /** Title printed at the top of the sheet unless the template says otherwise. */
  docTitle: string;
  taxMode: InvoiceTaxMode;
  fields: InvoiceFieldDef[];
}

export const INVOICE_FIELD_GROUP_LABELS: Record<InvoiceFieldGroup, string> = {
  buyer: "مشخصات خریدار",
  seller: "مشخصات فروشنده",
  extra: "اطلاعات تکمیلی فاکتور",
};

const BUYER_FULL: InvoiceFieldDef[] = [
  { id: "buyerNationalId", label: "شناسه ملی خریدار", group: "buyer" },
  { id: "buyerEconomicCode", label: "کد اقتصادی خریدار", group: "buyer" },
  { id: "buyerRegistrationNumber", label: "شماره ثبت خریدار", group: "buyer" },
  { id: "buyerPostalCode", label: "کد پستی خریدار", group: "buyer" },
  { id: "buyerAddress", label: "نشانی خریدار", group: "buyer", kind: "textarea" },
  { id: "buyerPhone", label: "تلفن خریدار", group: "buyer" },
];

const SELLER_FULL: InvoiceFieldDef[] = [
  { id: "sellerName", label: "نام فروشنده", group: "seller" },
  { id: "sellerNationalId", label: "شناسه ملی فروشنده", group: "seller" },
  { id: "sellerEconomicCode", label: "کد اقتصادی فروشنده", group: "seller" },
  { id: "sellerRegistrationNumber", label: "شماره ثبت فروشنده", group: "seller" },
  { id: "sellerPostalCode", label: "کد پستی فروشنده", group: "seller" },
  { id: "sellerAddress", label: "نشانی فروشنده", group: "seller", kind: "textarea" },
  { id: "sellerPhone", label: "تلفن فروشنده", group: "seller" },
];

export const INVOICE_TYPES: InvoiceTypeDef[] = [
  {
    id: "official",
    label: "فاکتور رسمی",
    description: "با مالیات و مشخصات کامل خریدار و فروشنده (شناسه ملی، کد اقتصادی، شماره ثبت، نشانی و کد پستی).",
    docTitle: "فاکتور رسمی فروش",
    taxMode: "required",
    fields: [
      ...BUYER_FULL,
      ...SELLER_FULL,
      { id: "invoiceSerial", label: "سریال فاکتور رسمی", group: "extra" },
    ],
  },
  {
    id: "unofficial",
    label: "فاکتور غیر رسمی",
    description: "بدون مالیات؛ فقط نام خریدار، کد ملی و نشانی.",
    docTitle: "فاکتور فروش",
    taxMode: "none",
    fields: [
      { id: "buyerNationalId", label: "کد ملی خریدار", group: "buyer" },
      { id: "buyerAddress", label: "نشانی خریدار", group: "buyer", kind: "textarea" },
    ],
  },
  {
    id: "wholesale",
    label: "فاکتور عمده‌فروشی",
    description: "با مالیات، کد اقتصادی خریدار، شرایط پرداخت و روش تحویل.",
    docTitle: "فاکتور عمده‌فروشی",
    taxMode: "required",
    fields: [
      { id: "buyerEconomicCode", label: "کد اقتصادی خریدار", group: "buyer" },
      { id: "buyerNationalId", label: "شناسه ملی خریدار", group: "buyer" },
      { id: "buyerAddress", label: "نشانی خریدار", group: "buyer", kind: "textarea" },
      { id: "buyerPhone", label: "تلفن خریدار", group: "buyer" },
      { id: "paymentTerms", label: "شرایط پرداخت", group: "extra", placeholder: "مثلاً نقدی یا ۳۰ روزه" },
      { id: "deliveryMethod", label: "روش تحویل", group: "extra", placeholder: "مثلاً باربری یا پیک" },
      { id: "salesperson", label: "نام بازاریاب", group: "extra" },
    ],
  },
  {
    id: "retail",
    label: "فاکتور خرده‌فروشی",
    description: "بدون مالیات؛ فروش تک‌فروشی با نام فروشنده.",
    docTitle: "فاکتور خرده‌فروشی",
    taxMode: "none",
    fields: [
      { id: "buyerNationalId", label: "کد ملی خریدار", group: "buyer" },
      { id: "salesperson", label: "نام فروشنده", group: "extra" },
    ],
  },
  {
    id: "gift",
    label: "فاکتور هدیه",
    description: "بدون مالیات؛ نام گیرنده، مناسبت و پیام هدیه.",
    docTitle: "فاکتور هدیه",
    taxMode: "none",
    fields: [
      { id: "recipientName", label: "نام گیرنده", group: "extra" },
      { id: "recipientPhone", label: "تماس گیرنده", group: "extra" },
      { id: "occasion", label: "مناسبت", group: "extra", placeholder: "تولد، ازدواج، سپاس…" },
      { id: "giftMessage", label: "پیام هدیه", group: "extra", kind: "textarea" },
    ],
  },
  {
    id: "organizational",
    label: "فاکتور سازمانی",
    description: "با مالیات و مشخصات کامل سازمان خریدار، شماره قرارداد و سفارش خرید.",
    docTitle: "فاکتور سازمانی",
    taxMode: "required",
    fields: [
      ...BUYER_FULL,
      ...SELLER_FULL,
      { id: "contractNumber", label: "شماره قرارداد", group: "extra" },
      { id: "purchaseOrderNumber", label: "شماره سفارش خرید", group: "extra" },
      { id: "paymentTerms", label: "شرایط پرداخت", group: "extra" },
    ],
  },
  {
    id: "store",
    label: "فاکتور فروشگاهی",
    description: "بدون مالیات؛ شماره شعبه و نام فروشنده.",
    docTitle: "فاکتور فروشگاهی",
    taxMode: "none",
    fields: [
      { id: "buyerNationalId", label: "کد ملی خریدار", group: "buyer" },
      { id: "storeBranch", label: "شماره یا نام شعبه", group: "extra" },
      { id: "salesperson", label: "نام فروشنده", group: "extra" },
    ],
  },
  {
    id: "international",
    label: "فاکتور بین‌المللی",
    description: "مشخصات شرکت خارجی خریدار، ارز فاکتور، اینکوترمز و روش حمل؛ مالیات اختیاری است.",
    docTitle: "فاکتور بین‌المللی فروش",
    taxMode: "optional",
    fields: [
      { id: "buyerCompanyName", label: "نام شرکت خریدار", group: "buyer" },
      { id: "buyerCountry", label: "کشور خریدار", group: "buyer" },
      { id: "buyerNationalId", label: "شماره ثبت یا شناسه خریدار", group: "buyer" },
      { id: "buyerTaxId", label: "شماره مالیاتی خریدار", group: "buyer" },
      { id: "buyerAddress", label: "نشانی خریدار", group: "buyer", kind: "textarea" },
      { id: "buyerEmail", label: "ایمیل خریدار", group: "buyer" },
      { id: "buyerPhone", label: "تلفن خریدار", group: "buyer" },
      ...SELLER_FULL,
      { id: "currency", label: "ارز فاکتور", group: "extra", placeholder: "مثلاً USD یا EUR" },
      { id: "incoterm", label: "شرایط اینکوترمز", group: "extra", placeholder: "مثلاً FOB یا CIF" },
      { id: "shippingMethod", label: "روش حمل", group: "extra" },
      { id: "destinationPort", label: "بندر یا مقصد", group: "extra" },
    ],
  },
  {
    id: "intercity",
    label: "فاکتور بین‌شهری",
    description: "برای ارسال به شهر دیگر؛ مشخصات گیرنده، شهر مقصد و روش ارسال؛ مالیات اختیاری است.",
    docTitle: "فاکتور فروش بین‌شهری",
    taxMode: "optional",
    fields: [
      { id: "buyerNationalId", label: "کد ملی خریدار", group: "buyer" },
      { id: "buyerPhone", label: "تلفن خریدار", group: "buyer" },
      { id: "buyerAddress", label: "نشانی خریدار", group: "buyer", kind: "textarea" },
      { id: "recipientName", label: "نام گیرنده", group: "extra" },
      { id: "recipientPhone", label: "تماس گیرنده", group: "extra" },
      { id: "destinationCity", label: "شهر مقصد", group: "extra" },
      { id: "shippingMethod", label: "روش ارسال", group: "extra", placeholder: "مثلاً باربری، پست یا پیک" },
      { id: "shippingCost", label: "هزینهٔ ارسال", group: "extra" },
    ],
  },
  {
    id: "test",
    label: "فاکتور تست",
    description: "برای آزمایش و تمرین؛ بدون مالیات.",
    docTitle: "فاکتور تست",
    taxMode: "none",
    fields: [
      { id: "testNote", label: "توضیح تست", group: "extra", kind: "textarea" },
    ],
  },
];

export const DEFAULT_INVOICE_TYPE: InvoiceTypeId = "unofficial";

export const INVOICE_TYPE_LABELS = Object.fromEntries(
  INVOICE_TYPES.map((type) => [type.id, type.label]),
) as Record<InvoiceTypeId, string>;

export function isInvoiceTypeId(value: unknown): value is InvoiceTypeId {
  return typeof value === "string" && INVOICE_TYPES.some((type) => type.id === value);
}

export function normalizeInvoiceType(value: unknown): InvoiceTypeId {
  return isInvoiceTypeId(value) ? value : DEFAULT_INVOICE_TYPE;
}

export function invoiceTypeDef(value: unknown): InvoiceTypeDef {
  const id = normalizeInvoiceType(value);
  return INVOICE_TYPES.find((type) => type.id === id) ?? INVOICE_TYPES[1];
}

/** Tax on or off for this kind of invoice; "required" and "none" ignore the request. */
export function invoiceTaxEnabled(type: unknown, requested: boolean): boolean {
  const mode = invoiceTypeDef(type).taxMode;
  if (mode === "required") return true;
  if (mode === "none") return false;
  return requested === true;
}

/** Keeps only the fields of this invoice kind, with clean short values. */
export function normalizeInvoiceDetails(
  type: unknown,
  raw: unknown,
): Record<string, string> {
  let source = raw;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      source = null;
    }
  }
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};
  const data = source as Record<string, unknown>;
  const details: Record<string, string> = {};
  for (const field of invoiceTypeDef(type).fields) {
    const value = data[field.id];
    if (typeof value !== "string") continue;
    const clean = value.trim().slice(0, field.maxLength ?? 400);
    if (clean) details[field.id] = clean;
  }
  return details;
}

export function serializeInvoiceDetails(details: Record<string, string>): string {
  return JSON.stringify(details ?? {});
}

export function parseInvoiceDetails(type: unknown, raw: string | null): Record<string, string> {
  if (!raw) return {};
  return normalizeInvoiceDetails(type, raw);
}

/** Detail fields of this invoice kind that have a value, in form order. */
export function filledInvoiceFields(
  type: unknown,
  details: Record<string, string>,
): { group: InvoiceFieldGroup; label: string; value: string }[] {
  return invoiceTypeDef(type)
    .fields.filter((field) => details[field.id])
    .map((field) => ({ group: field.group, label: field.label, value: details[field.id] }));
}
