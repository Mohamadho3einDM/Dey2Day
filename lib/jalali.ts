/**
 * Small Jalali (Persian) calendar helper.
 *
 * Internally the site stores ISO `YYYY-MM-DD` Gregorian dates. This module
 * converts them to and from the Jalali calendar for the admin forms, using the
 * built-in Persian calendar of `Intl`, so no extra package is needed.
 */
import { faDigits, faNumber } from "./format";

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/** Saturday-first weekday names, as Persian calendars print them. */
export const JALALI_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const PERSIAN = new Intl.DateTimeFormat("en-US-u-ca-persian", {
  timeZone: "UTC",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function toParts(date: Date): JalaliDate {
  const parts = PERSIAN.formatToParts(date);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value.replace(/\D/g, "") ?? 0);
  return { year: read("year"), month: read("month"), day: read("day") };
}

function toMs(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getTime();
}

function addDays(iso: string, days: number): string {
  return new Date(toMs(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Jalali parts for an ISO Gregorian date, or null for a bad value. */
export function isoToJalali(iso: string | null | undefined): JalaliDate | null {
  if (!iso || !ISO_DATE.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return toParts(date);
}

/** ISO Gregorian date for a Jalali date. */
export function jalaliToIso(target: JalaliDate): string {
  // The first day of a Jalali year is around 21 March of the Gregorian year
  // before it, so this guess lands within a few days of the answer.
  let cursor = new Date(Date.UTC(target.year + 621, target.month + 1, target.day))
    .toISOString()
    .slice(0, 10);

  for (let step = 0; step < 40; step += 1) {
    const current = toParts(new Date(`${cursor}T00:00:00Z`));
    if (
      current.year === target.year &&
      current.month === target.month &&
      current.day === target.day
    ) {
      return cursor;
    }
    const before =
      current.year < target.year ||
      (current.year === target.year &&
        (current.month < target.month ||
          (current.month === target.month && current.day < target.day)));
    cursor = addDays(cursor, before ? 1 : -1);
  }
  return cursor;
}

/** Number of days in a Jalali month (29 in Esfand of a common year). */
export function jalaliMonthLength(year: number, month: number): number {
  const start = jalaliToIso({ year, month, day: 1 });
  const next =
    month === 12
      ? jalaliToIso({ year: year + 1, month: 1, day: 1 })
      : jalaliToIso({ year, month: month + 1, day: 1 });
  return Math.round((toMs(next) - toMs(start)) / 86_400_000);
}

/** Column of the first day of a Jalali month, 0 = Saturday. */
export function jalaliWeekdayOfFirst(year: number, month: number): number {
  const weekday = new Date(`${jalaliToIso({ year, month, day: 1 })}T00:00:00Z`).getUTCDay();
  return (weekday + 1) % 7;
}

/** Jalali today in Tehran, as ISO Gregorian. */
export function todayJalaliIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** ISO date as a Persian Jalali label, e.g. «۱۲ اسفند ۱۴۰۵». */
export function formatJalaliDate(iso: string | null | undefined): string {
  const date = isoToJalali(iso);
  if (!date) return "—";
  return `${faNumber(date.day)} ${JALALI_MONTHS[date.month - 1]} ${faDigits(String(date.year))}`;
}

/** Jalali month and year, e.g. «اسفند ۱۴۰۵». */
export function formatJalaliMonth(year: number, month: number): string {
  return `${JALALI_MONTHS[month - 1]} ${faDigits(String(year))}`;
}
