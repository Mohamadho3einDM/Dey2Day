import type { Locale } from "./i18n";

const INTL_LOCALE: Record<Locale, string> = {
  fa: "fa-IR",
  en: "en-GB",
  ar: "ar-EG",
};

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const dateTimeFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const numberFormatters = new Map<string, Intl.NumberFormat>();

function dateFormatter(locale: Locale): Intl.DateTimeFormat {
  const key = INTL_LOCALE[locale];
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(key, { day: "numeric", month: "long", year: "numeric" });
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

/** Formats an ISO date (YYYY-MM-DD) in the visitor's language and calendar. */
export function formatDate(value: string | null | undefined, locale: Locale = "fa"): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter(locale).format(date);
}

/** Formats a number with the digits and separators of the given language. */
export function formatNumber(value: number, locale: Locale = "fa"): string {
  const key = INTL_LOCALE[locale];
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(key);
    numberFormatters.set(key, formatter);
  }
  return formatter.format(value);
}

/** Formats an ISO date as a Jalali Persian date. */
export function formatFaDate(value: string | null | undefined): string {
  return formatDate(value, "fa");
}

/** Formats a stored timestamp (ISO) as a Jalali date with the time of day. */
export function formatFaDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatDate(value, "fa");
  const parts = dateTimeFormatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")} - ${get("hour")}:${get("minute")}`;
}

/** Formats a number with Persian digits and separators. */
export function faNumber(value: number): string {
  return formatNumber(value, "fa");
}

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const FA_DIGIT_CHARS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGIT_CHARS = "٠١٢٣٤٥٦٧٨٩";

/** Converts Latin digits in a free-form string to Persian digits. */
export function faDigits(input: string): string {
  return input.replace(/[0-9]/g, (digit) => FA_DIGITS[Number(digit)]);
}

/** Converts Persian/Arabic digits back to Latin digits. */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGIT_CHARS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(AR_DIGIT_CHARS.indexOf(digit)));
}

/**
 * Splits the stored selling-unit field into its separate units.
 * The panel saves several units in one field, e.g. «عدد، باکس کوچک».
 */
export function splitUnits(value: string | null | undefined): string[] {
  return (value ?? "")
    .split(/[,،]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Joins selling units into the one field the database stores. */
export function joinUnits(units: string[]): string {
  const clean = units.map((item) => item.trim()).filter(Boolean);
  return clean.length > 0 ? clean.join("، ") : "عدد";
}

/** Builds a `tel:` link from a display phone number in any digit script. */
export function telHref(phone: string): string {
  const digits = toLatinDigits(phone).replace(/[^\d+]/g, "");
  return `tel:${digits}`;
}
