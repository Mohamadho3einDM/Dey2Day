import { getDb } from "./db";
import { clampText } from "./accounting/utils";
import { toLatinDigits } from "./format";
import {
  TOPPING_IDS,
  normalizeMobilePhone,
  toppingLabel,
  type ToppingId,
} from "./cookito-toppings";
import {
  DEFAULT_COOKITO_CONFIG,
  cookitoToppingLabel,
  enabledToppings,
  parseCookitoConfig,
  serializeCookitoConfig,
  type CookitoConfig,
} from "./cookito-config";

export { TOPPINGS, normalizeMobilePhone, toppingLabel, type Topping, type ToppingId } from "./cookito-toppings";
export {
  enabledToppings,
  effectiveMaxToppings,
  parseCookitoConfig,
  serializeCookitoConfig,
  type CookitoConfig,
  type CookitoToppingConfig,
} from "./cookito-config";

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

/** Ticket key saved with every entry, so one number enters one draw once. */
export function phoneKey(phone: string): string {
  return normalizeMobilePhone(phone);
}

/** The current, still open draw. Its id is the list entries belong to. */
export const CURRENT_DRAW_KEY = "cookito_current_draw_id";

export interface CookieDraw {
  id: string;
  winnerId: string;
  winnerName: string;
  winnerPhone: string;
  entryCount: number;
  createdAt: string;
}

/** One finished draw, with the winner shown in the panel. */
export interface CookitoDrawResult extends CookieDraw {
  winner: CookieEntry | null;
  /** Entries that took part, before the list reset. */
  entries: CookieEntry[];
}

/** Settings row that holds the editable cookito config as JSON. */
export const COOKITO_CONFIG_KEY = "cookito_config";

/** The builder settings the admin saved; built-in defaults until then. */
export async function getCookitoConfig(): Promise<CookitoConfig> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(COOKITO_CONFIG_KEY)
    .first<{ value: string }>()
    .catch(() => null);
  const value = typeof row?.value === "string" ? row.value : "";
  if (!value.trim()) {
    return { maxToppings: DEFAULT_COOKITO_CONFIG.maxToppings, toppings: [...DEFAULT_COOKITO_CONFIG.toppings] };
  }
  return parseCookitoConfig(value);
}

/** Saves the builder settings (max toppings and the topping list). */
export async function saveCookitoConfig(config: CookitoConfig): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)`,
    )
    .bind(COOKITO_CONFIG_KEY, serializeCookitoConfig(config), new Date().toISOString())
    .run();
}

/**
 * The current draw id. Keeps the one row in `settings`. Entries carry this
 * id, so after a draw the next number can join again under a new id.
 */
export async function currentDrawId(): Promise<string> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(CURRENT_DRAW_KEY)
    .first<{ value: string }>();
  const existing = (row?.value ?? "").trim();
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE value = value`,
    )
    .bind(CURRENT_DRAW_KEY, fresh, new Date().toISOString())
    .run();
  const saved = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(CURRENT_DRAW_KEY)
    .first<{ value: string }>();
  return (saved?.value ?? "").trim() || fresh;
}

/** Moves the panel to a fresh draw. Old entries keep the finished draw id. */
async function startNextDraw(): Promise<string> {
  const db = await getDb();
  const fresh = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)`,
    )
    .bind(CURRENT_DRAW_KEY, fresh, now)
    .run();
  return fresh;
}

/** True when this mobile number already entered the current draw. */
export async function phoneAlreadyEntered(
  phone: string,
  drawId?: string,
): Promise<boolean> {
  const key = phoneKey(phone);
  if (!key) return false;
  const current = drawId ?? (await currentDrawId());
  const db = await getDb();
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM cookito_entries WHERE phone_key = ? AND (draw_id = ? OR draw_id IS NULL)",
    )
    .bind(key, current)
    .first<{ n: number }>();
  return Number(row?.n ?? 0) > 0;
}


/** Cleans a visitor submission. Name and phone are needed for the draw. */
export function cleanCookieEntryInput(
  data: Record<string, unknown>,
  config: CookitoConfig = DEFAULT_COOKITO_CONFIG,
): CookieEntryInput | null {
  const enabledIds = new Set(enabledToppings(config).map((topping) => topping.id));
  const maxToppings = Math.max(1, config.maxToppings);
  const phone = clampText(data.phone, 32)
    .replace(/[^\d+\s-]/g, "")
    .trim()
    .slice(0, 32);
  const locale = clampText(data.locale, 8);
  const rawToppings = Array.isArray(data.toppings) ? data.toppings : [];
  const toppingIds: ToppingId[] = [];
  for (const value of rawToppings) {
    if (
      typeof value === "string" &&
      enabledIds.has(value) &&
      !toppingIds.includes(value as ToppingId)
    ) {
      toppingIds.push(value as ToppingId);
    }
  }
  if (toppingIds.length === 0) return null;
  if (toppingIds.length > maxToppings) toppingIds.length = maxToppings;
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
  drawId?: string,
  config?: CookitoConfig,
): Promise<string> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const draw = drawId ?? (await currentDrawId());
  const labels = config ?? (await getCookitoConfig());
  const toppingsText = input.toppingIds
    .map((toppingId) => cookitoToppingLabel(labels.toppings, toppingId, "fa"))
    .join("، ");
  await db
    .prepare(
      `INSERT INTO cookito_entries
         (id, name, phone, phone_key, toppings_json, toppings_text, locale, draw_id, ip_hash, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    )
    .bind(
      id,
      input.name,
      input.phone,
      phoneKey(input.phone),
      JSON.stringify(input.toppingIds),
      toppingsText,
      input.locale,
      draw,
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
        (value): value is ToppingId =>
          typeof value === "string" && value.length > 0 && (TOPPING_IDS.has(value) || value.length <= 40),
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

/** Newest entries of the current draw first (for the draw list in the panel). */
export async function listCookieEntries(limit = 1000): Promise<CookieEntry[]> {
  const drawId = await currentDrawId();
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, name, phone, toppings_json, toppings_text, locale, is_read, created_at
         FROM cookito_entries WHERE (draw_id = ? OR draw_id IS NULL)
        ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(drawId, limit)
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

function toDraw(row: {
  id: string;
  winner_id: string;
  winner_name: string;
  winner_phone: string;
  entry_count: number;
  created_at: string;
}): CookieDraw {
  return {
    id: row.id,
    winnerId: row.winner_id ?? "",
    winnerName: row.winner_name ?? "",
    winnerPhone: row.winner_phone ?? "",
    entryCount: Number(row.entry_count ?? 0),
    createdAt: row.created_at ?? "",
  };
}

/** Finished draws, newest first. */
export async function listCookieDraws(limit = 20): Promise<CookieDraw[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, winner_id, winner_name, winner_phone, entry_count, created_at
         FROM cookito_draws ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<{
      id: string;
      winner_id: string;
      winner_name: string;
      winner_phone: string;
      entry_count: number;
      created_at: string;
    }>();
  return results.map(toDraw);
}

/**
 * Runs one draw: picks one random winner from the current entries — every
 * mobile number once, in whatever format it was typed — saves the result,
 * and starts a fresh list for the next draw.
 */
export async function runCookieDraw(): Promise<CookitoDrawResult | null> {
  const drawId = await currentDrawId();
  const entries = await listCookieEntries(5000);
  if (entries.length === 0) return null;

  // One ticket per phone number: keep the first registration of each key.
  const byPhone = new Map<string, CookieEntry>();
  for (const entry of entries) {
    const key = phoneKey(entry.phone) || entry.id;
    if (!byPhone.has(key)) byPhone.set(key, entry);
  }
  const tickets = [...byPhone.values()];
  const winner = tickets[Math.floor(Math.random() * tickets.length)];
  const now = new Date().toISOString();

  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO cookito_draws (id, winner_id, winner_name, winner_phone, entry_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(drawId, winner.id, winner.name, winner.phone, tickets.length, now)
    .run();
  // Entries from before draw ids existed join this draw, so they do not
  // reappear in the next list.
  await db
    .prepare("UPDATE cookito_entries SET draw_id = ? WHERE draw_id IS NULL")
    .bind(drawId)
    .run();
  await startNextDraw();

  return {
    id: drawId,
    winnerId: winner.id,
    winnerName: winner.name,
    winnerPhone: winner.phone,
    entryCount: tickets.length,
    createdAt: now,
    winner,
    entries,
  };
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
