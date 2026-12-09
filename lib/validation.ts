import type { MediaInput, MediaType, ProductInput } from "./types";
import { sanitizeRichText } from "./sanitize";
import { parseMoney } from "./accounting/utils";

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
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
      salePrice: parseMoney(body.salePrice),
      unit: asString(body.unit, 24).trim() || "عدد",
      sku: asString(body.sku, 40).trim(),
      media,
    },
  };
}
