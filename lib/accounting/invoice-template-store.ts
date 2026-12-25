import { getDb } from "@/lib/db";
import {
  DEFAULT_INVOICE_TEMPLATE,
  parseInvoiceTemplate,
  serializeInvoiceTemplate,
  type InvoiceTemplate,
} from "./invoice-template";

/** Key of the invoice template in the shared `settings` table. */
const TEMPLATE_KEY = "invoice_template";

/** Reads the owner's invoice template, falling back to the built-in look. */
export async function getInvoiceTemplate(): Promise<InvoiceTemplate> {
  try {
    const db = await getDb();
    const row = await db
      .prepare("SELECT value FROM settings WHERE `key` = ?")
      .bind(TEMPLATE_KEY)
      .first<{ value: string }>();
    return row ? parseInvoiceTemplate(row.value) : DEFAULT_INVOICE_TEMPLATE;
  } catch (error) {
    console.error("getInvoiceTemplate failed", error);
    return DEFAULT_INVOICE_TEMPLATE;
  }
}

/** Saves the whole template in one upsert. */
export async function saveInvoiceTemplate(template: InvoiceTemplate): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(TEMPLATE_KEY, serializeInvoiceTemplate(template), now)
    .run();
}
