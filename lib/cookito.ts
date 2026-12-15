import { getDb } from "./db";
import { clampText } from "./accounting/utils";
import { toLatinDigits } from "./format";
import {
  TOPPING_IDS,
  toppingLabel,
  type ToppingId,
} from "./cookito-toppings";

export { TOPPINGS, toppingLabel, type Topping, type ToppingId } from "./cookito-toppings";

/**
 * The «کوکیتو» builder. A visitor picks cookie toppings, sees them land on a
 * big cookie, and enters the draw. Entries are stored for the bakery to run
 * the draw from; the topping list is chosen from a fixed set.
 */
export interface CookieEntry {
  id: string;
  name: string;
  phone: string;
  toppingIds: ToppingId[];
  /** Human-readable Persian summary, e.g. «چیپس شکلات، پسته». */
  toppingsText: string;
  locale: string;
  isRead: boolean;
  createdAt: string;
}

export interface CookieEntryInput {
  name: string;
  phone: string;
  toppingIds: ToppingId[];
  locale: string;
}

/** Cleans a visitor submission. Name and phone are needed for the draw. */
export function cleanCookieEntryInput(
  data: Record<string, unknown>,
): CookieEntryInput | null {
  const phone = clampText(data.phone, 32)
    .replace(/[^\d+\s-]/g, "")
    .trim()
    .slice(0, 32);
  const locale = clampText(data.locale, 8);
  const rawToppings = Array.isArray(data.toppings) ? data.toppings : [];
  const toppingIds: ToppingId[] = [];
  for (const value of rawToppings) {
    if (typeof value === "string" && TOPPING_IDS.has(value) && !toppingIds.includes(value as ToppingId)) {
      toppingIds.push(value as ToppingId);
    }
  }
  if (toppingIds.length === 0) return null;
  if (!phone) return null;
  return {
    name: clampText(data.name, 80),
    phone: toLatinDigits(phone),
    toppingIds,
    locale: ["fa", "en", "ar"].includes(locale) ? locale : "fa",
  };
}

export async function createCookieEntry(
  input: CookieEntryInput,
  ipHash = "",
): Promise<string> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const toppingsText = input.toppingIds.map((id) => toppingLabel(id, "fa")).join("، ");
  await db
    .prepare(
      `INSERT INTO cookito_entries
         (id, name, phone, toppings_json, toppings_text, locale, ip_hash, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    )
    .bind(
      id,
      input.name,
      input.phone,
      JSON.stringify(input.toppingIds),
      toppingsText,
      input.locale,
      ipHash,
      new Date().toISOString(),
    )
    .run();
  return id;
}

/** How many entries one visitor address sent in the last hour (spam guard). */
export async function recentCookieCount(ipHash: string, sinceIso: string): Promise<number> {
  if (!ipHash) return 0;
  const db = await getDb();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM cookito_entries WHERE ip_hash = ? AND created_at >= ?")
    .bind(ipHash, sinceIso)
    .first<{ n: number }>();
  return Number(row?.n ?? 0);
}

function toEntry(row: {
  id: string;
  name: string;
  phone: string;
  toppings_json: string;
  toppings_text: string;
  locale: string;
  is_read: number;
  created_at: string;
}): CookieEntry {
  let toppingIds: ToppingId[] = [];
  try {
    const parsed = JSON.parse(row.toppings_json ?? "[]") as unknown;
    if (Array.isArray(parsed)) {
      toppingIds = parsed.filter(
        (value): value is ToppingId => typeof value === "string" && TOPPING_IDS.has(value),
      );
    }
  } catch {
    toppingIds = [];
  }
  return {
    id: row.id,
    name: row.name ?? "",
    phone: row.phone ?? "",
    toppingIds,
    toppingsText: row.toppings_text ?? "",
    locale: row.locale ?? "fa",
    isRead: Number(row.is_read) === 1,
    createdAt: row.created_at ?? "",
  };
}

/** Newest entries first (for the draw list in the panel). */
export async function listCookieEntries(limit = 1000): Promise<CookieEntry[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, name, phone, toppings_json, toppings_text, locale, is_read, created_at
         FROM cookito_entries ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<{
      id: string;
      name: string;
      phone: string;
      toppings_json: string;
      toppings_text: string;
      locale: string;
      is_read: number;
      created_at: string;
    }>();
  return results.map(toEntry);
}

export async function setCookieEntryRead(id: string, isRead: boolean): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .prepare("UPDATE cookito_entries SET is_read = ? WHERE id = ?")
    .bind(isRead ? 1 : 0, id)
    .run();
  return result.meta.changes > 0;
}

export async function deleteCookieEntry(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .prepare("DELETE FROM cookito_entries WHERE id = ?")
    .bind(id)
    .run();
  return result.meta.changes > 0;
}
