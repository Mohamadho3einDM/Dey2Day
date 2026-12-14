import { getDb } from "./db";
import { clampText } from "./accounting/utils";
import { toLatinDigits } from "./format";

/** One message from the public «انتقادات و پیشنهادات» box. */
export interface FeedbackMessage {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  message: string;
  locale: string;
  isRead: boolean;
  createdAt: string;
}

export interface FeedbackInput {
  firstName: string;
  lastName: string;
  phone: string;
  message: string;
  locale: string;
}

/** Cleans a visitor submission. Only the message text is required. */
export function cleanFeedbackInput(data: Record<string, unknown>): FeedbackInput | null {
  const message = clampText(data.message, 2000);
  if (!message) return null;
  const phone = clampText(data.phone, 32)
    .replace(/[^\d+\s-]/g, "")
    .trim()
    .slice(0, 32);
  const locale = clampText(data.locale, 8);
  return {
    firstName: clampText(data.firstName, 80),
    lastName: clampText(data.lastName, 80),
    phone: toLatinDigits(phone),
    message,
    locale: ["fa", "en", "ar"].includes(locale) ? locale : "fa",
  };
}

export async function createFeedback(input: FeedbackInput, ipHash = ""): Promise<string> {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO feedback_messages
         (id, first_name, last_name, phone, message, locale, ip_hash, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    )
    .bind(
      id,
      input.firstName,
      input.lastName,
      input.phone,
      input.message,
      input.locale,
      ipHash,
      new Date().toISOString(),
    )
    .run();
  return id;
}

/** How many messages one visitor address sent in the last hour (spam guard). */
export async function recentFeedbackCount(ipHash: string, sinceIso: string): Promise<number> {
  if (!ipHash) return 0;
  const db = await getDb();
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM feedback_messages WHERE ip_hash = ? AND created_at >= ?")
    .bind(ipHash, sinceIso)
    .first<{ n: number }>();
  return Number(row?.n ?? 0);
}

function toFeedback(row: {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  message: string;
  locale: string;
  is_read: number;
  created_at: string;
}): FeedbackMessage {
  return {
    id: row.id,
    firstName: row.first_name ?? "",
    lastName: row.last_name ?? "",
    phone: row.phone ?? "",
    message: row.message ?? "",
    locale: row.locale ?? "fa",
    isRead: Number(row.is_read) === 1,
    createdAt: row.created_at ?? "",
  };
}

/** Newest messages first. */
export async function listFeedback(limit = 500): Promise<FeedbackMessage[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, first_name, last_name, phone, message, locale, is_read, created_at
         FROM feedback_messages ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<{
      id: string;
      first_name: string;
      last_name: string;
      phone: string;
      message: string;
      locale: string;
      is_read: number;
      created_at: string;
    }>();
  return results.map(toFeedback);
}

export async function setFeedbackRead(id: string, isRead: boolean): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .prepare("UPDATE feedback_messages SET is_read = ? WHERE id = ?")
    .bind(isRead ? 1 : 0, id)
    .run();
  return result.meta.changes > 0;
}

export async function deleteFeedback(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .prepare("DELETE FROM feedback_messages WHERE id = ?")
    .bind(id)
    .run();
  return result.meta.changes > 0;
}
