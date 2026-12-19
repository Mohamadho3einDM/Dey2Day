import type { JournalInput, MediaInput, MediaType, ProductInput } from "./types";
import { sanitizeRichText } from "./sanitize";
import { parseMoney } from "./accounting/utils";

/**
 * Persian letters written with Latin letters, so a product URL stays ASCII.
 * The host mangles a Persian path, so every slug must be Latin.
 */
const LETTER_MAP: Record<string, string> = {
  آ: "a",
  ا: "a",
  أ: "a",
  إ: "e",
  ب: "b",
  پ: "p",
  ت: "t",
  ث: "s",
  ج: "j",
  چ: "ch",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "z",
  ر: "r",
  ز: "z",
  ژ: "zh",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "z",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "gh",
  ک: "k",
  ك: "k",
  گ: "g",
  ل: "l",
  م: "m",
  ن: "n",
  و: "u",
  ه: "h",
  ی: "i",
  ي: "i",
  ئ: "e",
  ؤ: "o",
  ة: "h",
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

/** Writes each Persian letter in Latin letters; other letters stay as they are. */
function toLatinLetters(input: string): string {
  let out = "";
  for (const letter of input) out += LETTER_MAP[letter] ?? letter;
  return out;
}

export function slugify(input: string): string {
  return toLatinLetters(input)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function asString(value: unknown, max = 5000): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function asBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function isMediaUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export type ValidationResult =
  | { ok: true; value: ProductInput }
  | { ok: false; error: string };

export function validateProductInput(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های ارسالی معتبر نیست." };
  }

  const body = raw as Record<string, unknown>;
  const title = asString(body.title, 160).trim();
  const category = asString(body.category, 80).trim();

  if (title.length < 2) return { ok: false, error: "عنوان محصول را وارد کنید." };
  if (!category) return { ok: false, error: "دسته‌بندی محصول را انتخاب کنید." };

  const bakingDateRaw = asString(body.bakingDate, 10);
  if (bakingDateRaw && !/^\d{4}-\d{2}-\d{2}$/.test(bakingDateRaw)) {
    return { ok: false, error: "تاریخ پخت باید به شکل ۲۰۲۶-۱۱-۱۸ باشد." };
  }

  const rawMedia = Array.isArray(body.media) ? body.media : [];
  if (rawMedia.length > 30) {
    return { ok: false, error: "حداکثر ۳۰ فایل رسانه برای هر محصول مجاز است." };
  }

  const media: MediaInput[] = [];
  for (const item of rawMedia) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const url = asString(entry.url, 2000).trim();
    const type: MediaType = entry.type === "video" ? "video" : "image";
    if (!url) continue;
    if (!isMediaUrl(url)) {
      return { ok: false, error: "آدرس رسانه باید با / یا http(s):// شروع شود." };
    }
    media.push({ type, url });
  }

  const unit = asString(body.unit, 160).trim() || "عدد";
  const units = unit.split(",").map((item) => item.trim()).filter(Boolean);

  const rawPrices = body.unitPrices && typeof body.unitPrices === "object" && !Array.isArray(body.unitPrices)
    ? (body.unitPrices as Record<string, unknown>)
    : {};
  const unitPrices: Record<string, number> = {};
  for (const [key, value] of Object.entries(rawPrices)) {
    const cleanKey = key.trim();
    if (!cleanKey) continue;
    const price = parseMoney(value);
    if (price >= 0) unitPrices[cleanKey] = price;
  }
  // Keep one fallback price per selected unit that has no explicit price.
  for (const item of units) {
    if (unitPrices[item] === undefined) unitPrices[item] = 0;
  }

  let salePrice = parseMoney(body.salePrice);
  if (salePrice <= 0) {
    const firstUnit = units[0];
    if (firstUnit && unitPrices[firstUnit] && unitPrices[firstUnit] > 0) salePrice = unitPrices[firstUnit];
    else {
      const values = Object.values(unitPrices).filter((value) => value > 0);
      if (values.length > 0) salePrice = values[0];
    }
  }

  const slug = slugify(asString(body.slug, 120)) || slugify(title) || `product-${Date.now()}`;

  return {
    ok: true,
    value: {
      title,
      slug,
      description: sanitizeRichText(asString(body.description, 20000)),
      category,
      bakingDate: bakingDateRaw || null,
      bakingHistory: asString(body.bakingHistory, 20000),
      ingredients: asString(body.ingredients, 5000),
      isArchived: asBoolean(body.isArchived),
      isFeatured: asBoolean(body.isFeatured),
      salePrice,
      unitPrices,
      unit,
      sku: asString(body.sku, 40).trim(),
      media,
    },
  };
}


export type JournalValidationResult =
  | { ok: true; value: JournalInput }
  | { ok: false; error: string };

export function validateJournalInput(raw: unknown): JournalValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های ارسالی معتبر نیست." };
  }

  const body = raw as Record<string, unknown>;
  const asText = (value: unknown, max = 8000) =>
    typeof value === "string" ? value.slice(0, max) : "";

  const titleFa = asText(body.titleFa, 160).trim();
  if (titleFa.length < 2) {
    return { ok: false, error: "عنوان فارسی ژورنال را وارد کنید." };
  }

  const titleEn = asText(body.titleEn, 160).trim() || titleFa;
  const titleAr = asText(body.titleAr, 160).trim() || titleFa;

  const slug = slugify(asText(body.slug, 120)) || slugify(titleFa) || "journal-" + Date.now();

  const publishedAtRaw = asText(body.publishedAt, 10).trim();
  if (publishedAtRaw && !/^\d{4}-\d{2}-\d{2}$/.test(publishedAtRaw)) {
    return { ok: false, error: "تاریخ انتشار باید به شکل ۲۰۲۶-۰۱-۱۲ باشد." };
  }
  const publishedAt = publishedAtRaw || new Date().toISOString().slice(0, 10);

  const cover = asText(body.cover, 500).trim();
  if (cover && !isMediaUrl(cover)) {
    return { ok: false, error: "نشانی تصویر کاور باید با / یا http(s):// شروع شود." };
  }

  const excerptFa = asText(body.excerptFa, 500).trim();
  const excerptEn = asText(body.excerptEn, 500).trim() || excerptFa;
  const excerptAr = asText(body.excerptAr, 500).trim() || excerptFa;

  const bodyFa = asText(body.bodyFa, 20000).trim();
  if (bodyFa.length < 2) {
    return { ok: false, error: "متن فارسی ژورنال را وارد کنید." };
  }
  const bodyEn = asText(body.bodyEn, 20000).trim() || bodyFa;
  const bodyAr = asText(body.bodyAr, 20000).trim() || bodyFa;

  return {
    ok: true,
    value: {
      title: titleFa,
      slug,
      publishedAt,
      cover: cover || "/images/violet-cake.jpg",
      titleFa,
      titleEn,
      titleAr,
      excerptFa,
      excerptEn,
      excerptAr,
      bodyFa,
      bodyEn,
      bodyAr,
    },
  };
}
