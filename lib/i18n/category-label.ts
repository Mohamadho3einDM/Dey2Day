import type { Locale } from "../i18n";

const CATEGORY_LABELS: Record<string, Record<"en" | "ar", string>> = {
  "کیک": { en: "Cakes", ar: "الكيكات" },
  "نان": { en: "Breads", ar: "الخبز" },
  "شیرینی": { en: "Pastries", ar: "الحلويات" },
  "کوکی": { en: "Cookies", ar: "الكوكيز" },
  "جار کیک": { en: "Jar cakes", ar: "كيكات المرطبان" },
};

/** Display label for a category name in the visitor's language. */
export function categoryLabel(name: string, locale: Locale): string {
  if (locale === "fa") return name;
  return CATEGORY_LABELS[name]?.[locale] ?? name;
}
