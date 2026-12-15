/**
 * The «کوکیتو» topping catalog. Client-safe on purpose: the public builder
 * imports this file, so it must never pull in the database layer.
 */

export type ToppingId =
  | "choco-chips"
  | "pecan"
  | "hazelnut"
  | "raisin"
  | "coconut"
  | "mms"
  | "caramel"
  | "strawberry"
  | "pistachio"
  | "white-choco"
  | "oreo"
  | "lotus";

export interface Topping {
  id: ToppingId;
  fa: string;
  en: string;
  ar: string;
}

export const TOPPINGS: Topping[] = [
  { id: "choco-chips", fa: "چیپس شکلات", en: "Chocolate chips", ar: "رقائق الشوكولاتة" },
  { id: "pecan", fa: "پکان", en: "Pecan", ar: "بيكان" },
  { id: "hazelnut", fa: "فندق", en: "Hazelnut", ar: "بندق" },
  { id: "raisin", fa: "کشمش", en: "Raisins", ar: "زبيب" },
  { id: "coconut", fa: "نارگیل", en: "Coconut", ar: "جوز هند" },
  { id: "mms", fa: "اسمارتیز", en: "Smarties", ar: "سمارتيز" },
  { id: "caramel", fa: "کارامل", en: "Caramel", ar: "كراميل" },
  { id: "strawberry", fa: "توت‌فرنگی", en: "Strawberry", ar: "فراولة" },
  { id: "pistachio", fa: "پسته", en: "Pistachio", ar: "فستق" },
  { id: "white-choco", fa: "شکلات سفید", en: "White chocolate", ar: "شوكولاتة بيضاء" },
  { id: "oreo", fa: "اورئو", en: "Oreo", ar: "أوريو" },
  { id: "lotus", fa: "لوتوس", en: "Lotus", ar: "لوتس" },
];

export const TOPPING_IDS = new Set<string>(TOPPINGS.map((topping) => topping.id));

export function toppingLabel(id: ToppingId, locale: string): string {
  const topping = TOPPINGS.find((item) => item.id === id);
  if (!topping) return id;
  if (locale === "en") return topping.en;
  if (locale === "ar") return topping.ar;
  return topping.fa;
}

const FA_DIGITS_FOR_PHONE = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS_FOR_PHONE = "٠١٢٣٤٥٦٧٨٩";

/**
 * One key per mobile number, whatever format the visitor typed:
 * «۰۹۱۲…»، «0912…»، «+98 912…» and «98912…» all become «0912…».
 * Used so a number can enter a draw only once.
 */
export function normalizeMobilePhone(value: string): string {
  const latin = (value ?? "")
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS_FOR_PHONE.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(AR_DIGITS_FOR_PHONE.indexOf(digit)));
  let digits = latin.replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("98") && digits.length > 10) digits = `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith("9")) digits = `0${digits}`;
  return digits;
}
