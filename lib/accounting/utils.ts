import { faNumber, toLatinDigits } from "@/lib/format";

/** Money in this system is a whole Toman amount. */
export function parseMoney(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  const digits = toLatinDigits(String(value ?? "")).replace(/[^\d.-]/g, "");
  if (!digits) return 0;
  const amount = Number(digits);
  if (!Number.isFinite(amount)) return 0;
  return Math.max(0, Math.round(amount));
}

/** Quantity can be fractional, e.g. 1.5 kg of cake. */
export function parseQuantity(value: unknown): number {
  const digits = toLatinDigits(String(value ?? "")).replace(/[^\d.]/g, "");
  const quantity = Number(digits);
  if (!Number.isFinite(quantity)) return 0;
  return Math.max(0, Math.round(quantity * 1000) / 1000);
}

export function isValidIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** ISO date (YYYY-MM-DD) for a normalised input, or null. */
export function normalizeIsoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = toLatinDigits(value.trim());
  return isValidIsoDate(trimmed) ? trimmed : null;
}

/** Today in the atelier's timezone, as YYYY-MM-DD. */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** First day of the current month, as YYYY-MM-DD. */
export function monthStartIso(base = todayIso()): string {
  return `${base.slice(0, 7)}-01`;
}

export function addDaysIso(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Toman amount with Persian digits, e.g. «۱۲٬۵۰۰٬۰۰۰ تومان». */
export function formatMoney(amount: number): string {
  return `${faNumber(Number(amount) || 0)} تومان`;
}

/** Short Toman amount without the currency word, for dense tables. */
export function formatAmount(amount: number): string {
  return faNumber(Number(amount) || 0);
}

export function formatQuantity(quantity: number): string {
  return faNumber(Number(quantity) || 0);
}

export function clampText(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export const CUSTOMER_KIND_LABELS: Record<string, string> = {
  person: "شخص",
  store: "مغازه",
  company: "شرکت",
};

export const CUSTOMER_KIND_OPTIONS = ["person", "store", "company"] as const;

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  draft: "پیش‌نویس",
  issued: "قطعی‌شده",
  debt: "دارای بدهی",
  settled: "تسویه‌شده",
  canceled: "لغوشده",
};

export const INVOICE_STATUS_TONES: Record<string, string> = {
  draft: "bg-plum/10 text-plum/70",
  issued: "bg-lilac-soft text-plum-deep",
  debt: "bg-amber-100 text-amber-800",
  settled: "bg-mint text-goose",
  canceled: "bg-red-50 text-red-700",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  registered: "ثبت سفارش",
  confirmed: "تأیید و بیعانه",
  preparing: "در حال آماده‌سازی",
  ready: "آمادهٔ تحویل",
  delivered: "تحویل‌شده",
  settled: "تسویه‌شده",
  canceled: "لغوشده",
};

export const ORDER_STATUS_FLOW = [
  "registered",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "settled",
] as const;

/** Delivery clock in 30 minute steps, from 9:00 to 23:30. */
export const DELIVERY_TIMES: string[] = Array.from({ length: 30 }, (_, index) => {
  const minutes = 9 * 60 + index * 30;
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  return `${hour}:${minute}`;
});

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "نقدی",
  card: "کارت‌خوان",
  transfer: "کارت به کارت",
  cheque: "چک",
  other: "سایر",
};

/** Accounts and cash box that pay an expense. */
export const EXPENSE_SOURCE_LABELS: Record<string, string> = {
  perinaz: "حساب پریناز",
  parisa: "حساب پریسا",
  tanakha: "تنخواه",
};

/** The three ways a deposit is taken when the order is registered. */
export const DEPOSIT_METHOD_LABELS: Record<string, string> = {
  cash: "نقدی",
  card: "دستگاه پوز",
  transfer: "کارت به کارت",
};

export const ORDER_STATUS_TONES: Record<string, string> = {
  registered: "bg-plum/10 text-plum/80",
  confirmed: "bg-lilac-soft text-plum-deep",
  preparing: "bg-amber-100 text-amber-800",
  ready: "bg-mint text-goose",
  delivered: "bg-goose/20 text-goose",
  settled: "bg-goose text-white",
  canceled: "bg-red-50 text-red-700",
};
