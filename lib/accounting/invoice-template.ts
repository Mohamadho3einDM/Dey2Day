/**
 * Custom look of the printed invoice.
 *
 * The owner edits these values in the panel («قالب فاکتور چاپی»): header and
 * footer texts, order and visibility of the main blocks, and free layers
 * (text, image, box, line) placed on top of the sheet. The stored value is one
 * JSON document in the `settings` table.
 *
 * Kept free of database imports so the builder form can share the same types
 * and checks in the browser. Persistence lives in `invoice-template-store.ts`.
 */

import { faNumber, formatFaDate } from "@/lib/format";
import type { Invoice } from "./types";
import { formatMoney } from "./utils";
import { INVOICE_TYPE_LABELS, invoiceTypeDef, normalizeInvoiceType } from "./invoice-types";

export type InvoiceBlockId =
  | "header"
  | "meta"
  | "parties"
  | "items"
  | "totals"
  | "note"
  | "footer";

export interface InvoiceBlock {
  id: InvoiceBlockId;
  visible: boolean;
}

export const INVOICE_BLOCK_LABELS: Record<InvoiceBlockId, string> = {
  header: "سربرگ (لوگو، نام، شماره و تاریخ)",
  meta: "اطلاعات خریدار",
  parties: "مشخصات خریدار و فروشنده (فیلدهای نوع فاکتور)",
  items: "جدول اقلام",
  totals: "جمع و مبالغ",
  note: "توضیحات فاکتور",
  footer: "متن پایانی فوتر",
};

export type InvoiceLayerType = "text" | "image" | "box" | "line";

export const INVOICE_LAYER_TYPE_LABELS: Record<InvoiceLayerType, string> = {
  text: "متن",
  image: "تصویر",
  box: "کادر",
  line: "خط",
};

export interface InvoiceLayer {
  id: string;
  /** Name shown in the layer list in the panel. */
  name: string;
  type: InvoiceLayerType;
  /** Text of a text layer; supports {{tokens}} such as {{number}}. */
  text: string;
  /** Image address of an image layer. */
  src: string;
  /** Left edge, percent of the sheet width. */
  x: number;
  /** Top edge, percent of the sheet height. */
  y: number;
  /** Width, percent of the sheet width. */
  w: number;
  /** Height, percent of the sheet height (image, box). */
  h: number;
  /** Rotation in degrees. */
  rotate: number;
  /** 0 to 100. */
  opacity: number;
  /** Text size in points. */
  fontSize: number;
  color: string;
  background: string;
  borderColor: string;
  /** Border width in pixels. */
  borderWidth: number;
  /** Corner radius in pixels (box). */
  radius: number;
  align: "start" | "center" | "end";
  bold: boolean;
  /** True keeps the layer off the screen and only on the printed copy. */
  printOnly: boolean;
}

export interface InvoiceTemplate {
  businessName: string;
  businessTagline: string;
  businessLocation: string;
  docTitle: string;
  footerText: string;
  showLogo: boolean;
  logoUrl: string;
  headerLayout: "split" | "center";
  blocks: InvoiceBlock[];
  layers: InvoiceLayer[];
}

export const MAX_INVOICE_LAYERS = 30;

export const INVOICE_TOKENS: { token: string; label: string }[] = [
  { token: "{{number}}", label: "شمارهٔ فاکتور" },
  { token: "{{date}}", label: "تاریخ فاکتور" },
  { token: "{{customer}}", label: "نام خریدار" },
  { token: "{{customerCode}}", label: "کد مشتری" },
  { token: "{{customerPhone}}", label: "تماس خریدار" },
  { token: "{{status}}", label: "وضعیت فاکتور" },
  { token: "{{subtotal}}", label: "جمع فاکتور" },
  { token: "{{discount}}", label: "تخفیف" },
  { token: "{{total}}", label: "مبلغ نهایی" },
  { token: "{{paid}}", label: "پرداخت‌شده" },
  { token: "{{balance}}", label: "مانده" },
  { token: "{{previousBalance}}", label: "بدهی باقی‌مانده" },
  { token: "{{invoiceType}}", label: "نوع فاکتور" },
  { token: "{{buyerNationalId}}", label: "شناسه یا کد ملی خریدار" },
  { token: "{{buyerEconomicCode}}", label: "کد اقتصادی خریدار" },
  { token: "{{buyerPostalCode}}", label: "کد پستی خریدار" },
  { token: "{{buyerAddress}}", label: "نشانی خریدار" },
  { token: "{{sellerName}}", label: "نام فروشنده" },
  { token: "{{sellerEconomicCode}}", label: "کد اقتصادی فروشنده" },
];

export const DEFAULT_INVOICE_TEMPLATE: InvoiceTemplate = {
  businessName: "Dey2day",
  businessTagline: "قنادی دی — آرشیو و کارگاه",
  businessLocation: "مازندران، تنکابن",
  docTitle: "فاکتور فروش",
  footerText: "این فاکتور با سامانهٔ آرشیو قنادی دی صادر شده است. مبالغ به تومان است.",
  showLogo: true,
  logoUrl: "/brand/dey-logo-256.webp",
  headerLayout: "split",
  blocks: [
    { id: "header", visible: true },
    { id: "meta", visible: true },
    { id: "parties", visible: true },
    { id: "items", visible: true },
    { id: "totals", visible: true },
    { id: "note", visible: true },
    { id: "footer", visible: true },
  ],
  layers: [],
};

export function defaultInvoiceLayer(type: InvoiceLayerType, index: number): InvoiceLayer {
  const base: InvoiceLayer = {
    id: `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: `${INVOICE_LAYER_TYPE_LABELS[type]} ${faNumber(index + 1)}`,
    type,
    text: type === "text" ? "متن لایه" : "",
    src: type === "image" ? "/brand/dey-logo-256.webp" : "",
    x: 8,
    y: 40,
    w: 30,
    h: type === "line" ? 0 : type === "text" ? 0 : 12,
    rotate: 0,
    opacity: 100,
    fontSize: 12,
    color: "#4a1246",
    background: type === "box" ? "#f3e8ff" : "#ffffff",
    borderColor: "#800080",
    borderWidth: type === "line" ? 1 : type === "box" ? 1 : 0,
    radius: 8,
    align: "start",
    bold: false,
    printOnly: false,
  };
  return base;
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const IMAGE_URL = /^(https?:\/\/\S+|\/\S*)$/i;

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 10) / 10));
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_COLOR.test(value) ? value : fallback;
}

function normalizeLayer(raw: unknown, index: number): InvoiceLayer | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const type = item.type;
  if (type !== "text" && type !== "image" && type !== "box" && type !== "line") return null;

  const d = defaultInvoiceLayer(type, index);
  const align = item.align === "center" || item.align === "end" ? item.align : "start";

  return {
    id: text(item.id, 64) || d.id,
    name: text(item.name, 60) || d.name,
    type,
    text: text(item.text, 300),
    src: text(item.src, 500),
    x: clamp(item.x, -20, 120, d.x),
    y: clamp(item.y, -20, 120, d.y),
    w: clamp(item.w, 1, 100, d.w),
    h: clamp(item.h, 0, 200, d.h),
    rotate: clamp(item.rotate, -180, 180, 0),
    opacity: clamp(item.opacity, 0, 100, 100),
    fontSize: clamp(item.fontSize, 4, 72, d.fontSize),
    color: color(item.color, d.color),
    background: color(item.background, d.background),
    borderColor: color(item.borderColor, d.borderColor),
    borderWidth: clamp(item.borderWidth, 0, 20, d.borderWidth),
    radius: clamp(item.radius, 0, 100, d.radius),
    align,
    bold: item.bold === true,
    printOnly: item.printOnly === true,
  };
}

/**
 * Checks and cleans a template sent from the panel. Unknown blocks and layers
 * are dropped, numbers are clamped to safe ranges and every missing block is
 * added back so a block can never be lost for good.
 */
export function normalizeInvoiceTemplate(
  raw: unknown,
): { ok: true; template: InvoiceTemplate } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های قالب فاکتور معتبر نیست." };
  }
  const body = raw as Record<string, unknown>;
  const d = DEFAULT_INVOICE_TEMPLATE;

  const logoUrl = text(body.logoUrl, 500) || d.logoUrl;
  if (!IMAGE_URL.test(logoUrl)) {
    return { ok: false, error: "نشانی لوگوی فاکتور باید با https:// یا / شروع شود." };
  }

  const blocks: InvoiceBlock[] = [];
  const seen = new Set<InvoiceBlockId>();
  if (Array.isArray(body.blocks)) {
    for (const entry of body.blocks) {
      if (!entry || typeof entry !== "object") continue;
      const row = entry as Record<string, unknown>;
      const id = row.id;
      if (
        (id !== "header" &&
          id !== "meta" &&
          id !== "parties" &&
          id !== "items" &&
          id !== "totals" &&
          id !== "note" &&
          id !== "footer") ||
        seen.has(id)
      ) {
        continue;
      }
      seen.add(id);
      blocks.push({ id, visible: row.visible !== false });
    }
  }
  // Blocks missing from an older template slot in before the footer, so the
  // new buyer/seller block lands above the footer and not after it.
  for (const fallback of d.blocks) {
    if (seen.has(fallback.id)) continue;
    const footerIndex = blocks.findIndex((block) => block.id === "footer");
    if (footerIndex === -1) blocks.push({ ...fallback });
    else blocks.splice(footerIndex, 0, { ...fallback });
  }

  const layers: InvoiceLayer[] = [];
  if (Array.isArray(body.layers)) {
    for (let i = 0; i < body.layers.length; i += 1) {
      const layer = normalizeLayer(body.layers[i], layers.length);
      if (!layer) continue;
      if (layer.type === "image" && layer.src && !IMAGE_URL.test(layer.src)) {
        return { ok: false, error: "نشانی تصویر لایه باید با https:// یا / شروع شود." };
      }
      layers.push(layer);
      if (layers.length >= MAX_INVOICE_LAYERS) break;
    }
  }

  const template: InvoiceTemplate = {
    businessName: text(body.businessName, 80) || d.businessName,
    businessTagline: text(body.businessTagline, 120),
    businessLocation: text(body.businessLocation, 120),
    docTitle: text(body.docTitle, 80) || d.docTitle,
    footerText: text(body.footerText, 300),
    showLogo: body.showLogo !== false,
    logoUrl,
    headerLayout: body.headerLayout === "center" ? "center" : "split",
    blocks,
    layers,
  };

  return { ok: true, template };
}

export function serializeInvoiceTemplate(template: InvoiceTemplate): string {
  return JSON.stringify(template);
}

/** The built-in look of one invoice kind; the title follows the kind. */
export function defaultTemplateForType(type: unknown): InvoiceTemplate {
  const base = DEFAULT_INVOICE_TEMPLATE;
  return {
    ...base,
    docTitle: invoiceTypeDef(type).docTitle,
    blocks: base.blocks.map((block) => ({ ...block })),
    layers: [],
  };
}

/** Reads a stored value for rendering; never throws and always returns a template. */
export function parseInvoiceTemplate(
  raw: string,
  fallback: InvoiceTemplate = DEFAULT_INVOICE_TEMPLATE,
): InvoiceTemplate {
  const value = raw.trim();
  if (!value) return fallback;
  try {
    const result = normalizeInvoiceTemplate(JSON.parse(value));
    return result.ok ? result.template : fallback;
  } catch {
    return fallback;
  }
}

/** The values a text layer may use inside {{…}}. */
export function invoiceTokenValues(invoice: Invoice): Record<string, string> {
  return {
    number: faNumber(invoice.number),
    date: formatFaDate(invoice.issueDate),
    customer: invoice.customerName,
    customerCode: invoice.customerCode || "—",
    customerPhone: invoice.customerPhone || "—",
    status: invoice.status === "canceled" ? "لغوشده" : invoice.balance > 0 ? "دارای مانده" : "تسویه‌شده",
    subtotal: formatMoney(invoice.subtotal),
    discount: formatMoney(invoice.discount),
    total: formatMoney(invoice.total),
    paid: formatMoney(invoice.paid),
    balance: formatMoney(invoice.balance),
    previousBalance: formatMoney(Math.abs(invoice.previousBalance)),
    invoiceType: INVOICE_TYPE_LABELS[normalizeInvoiceType(invoice.type)],
    ...(invoice.details ?? {}),
  };
}

/** Replaces {{tokens}} in a text layer with the values of this invoice. */
export function applyInvoiceTokens(templateText: string, invoice: Invoice): string {
  const values = invoiceTokenValues(invoice);
  return templateText.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (match, key: string) =>
    key in values ? values[key] : match,
  );
}
