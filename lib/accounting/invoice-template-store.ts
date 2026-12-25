import { getDb } from "@/lib/db";
import {
  defaultTemplateForType,
  normalizeInvoiceTemplate,
  parseInvoiceTemplate,
  type InvoiceTemplate,
} from "./invoice-template";
import {
  INVOICE_TYPES,
  normalizeInvoiceType,
  type InvoiceTypeId,
} from "./invoice-types";

/** One template per invoice kind, stored as a JSON map in `settings`. */
const TEMPLATES_KEY = "invoice_templates";
/** The single template from the first version; read as a fallback only. */
const LEGACY_KEY = "invoice_template";

export type InvoiceTemplateMap = Record<InvoiceTypeId, InvoiceTemplate>;

async function readSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(key)
    .first<{ value: string }>();
  return row?.value ?? null;
}

async function writeSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(key, value, new Date().toISOString())
    .run();
}

function readLegacy(raw: string | null): InvoiceTemplate | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && Array.isArray((parsed as { blocks?: unknown }).blocks)) {
      return parseInvoiceTemplate(raw);
    }
  } catch {
    // Broken old value: fall back to the built-in look.
  }
  return null;
}

/** Every kind's template; kinds the owner never edited use the built-in look. */
export async function getInvoiceTemplates(): Promise<InvoiceTemplateMap> {
  const map = {} as InvoiceTemplateMap;
  try {
    const [rawMap, rawLegacy] = await Promise.all([
      readSetting(TEMPLATES_KEY),
      readSetting(LEGACY_KEY),
    ]);
    const legacy = readLegacy(rawLegacy);
    let stored: Record<string, unknown> = {};
    if (rawMap && rawMap.trim()) {
      try {
        const parsed = JSON.parse(rawMap);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          stored = parsed as Record<string, unknown>;
        }
      } catch {
        stored = {};
      }
    }
    for (const type of INVOICE_TYPES) {
      const entry = stored[type.id];
      if (entry && typeof entry === "object") {
        const result = normalizeInvoiceTemplate(entry);
        if (result.ok) {
          map[type.id] = result.template;
          continue;
        }
      }
      map[type.id] = legacy ? { ...legacy, blocks: legacy.blocks.map((b) => ({ ...b })), layers: legacy.layers.map((l) => ({ ...l })) } : defaultTemplateForType(type.id);
    }
  } catch (error) {
    console.error("getInvoiceTemplates failed", error);
    for (const type of INVOICE_TYPES) {
      map[type.id] = defaultTemplateForType(type.id);
    }
  }
  return map;
}

/** The template of one invoice kind. */
export async function getInvoiceTemplate(type: unknown = "unofficial"): Promise<InvoiceTemplate> {
  const id = normalizeInvoiceType(type);
  const templates = await getInvoiceTemplates();
  return templates[id];
}

/** Saves one kind's template and leaves the other kinds as they are. */
export async function saveInvoiceTemplate(
  type: unknown,
  template: InvoiceTemplate,
): Promise<void> {
  const id = normalizeInvoiceType(type);
  const templates = await getInvoiceTemplates();
  templates[id] = template;
  const clean: Partial<Record<InvoiceTypeId, InvoiceTemplate>> = {};
  for (const entry of INVOICE_TYPES) {
    clean[entry.id] = templates[entry.id];
  }
  // One row holds the whole map of kinds.
  await writeSetting(TEMPLATES_KEY, JSON.stringify(clean));
}
