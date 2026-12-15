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
