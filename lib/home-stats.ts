import { getDb } from "@/lib/db";
import { todayIso } from "@/lib/accounting/utils";

/**
 * Visits shown on the home page: a pseudo-random number between 10 and 200
 * that stays the same for the whole day and changes the next day.
 */
export function dailyVisits(day = todayIso()): number {
  let hash = 2166136261;
  for (let index = 0; index < day.length; index += 1) {
    hash ^= day.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return 10 + ((hash >>> 0) % 191);
}

export interface HomeStats {
  visits: number;
  /** Registered customers — Dey distribution centers. */
  centers: number;
  /** Invoices issued so far (not canceled or draft). */
  sales: number;
}

const SOLD_STATUSES = "('registered', 'issued', 'delivered', 'debt', 'settled')";

export async function getHomeStats(day = todayIso()): Promise<HomeStats> {
  const visits = dailyVisits(day);
  try {
    const db = await getDb();
    const [customers, sales] = await Promise.all([
      db.prepare("SELECT COUNT(*) AS value FROM customers").first<{ value: number }>(),
      db
        .prepare(`SELECT COUNT(*) AS value FROM invoices WHERE status IN ${SOLD_STATUSES}`)
        .first<{ value: number }>(),
    ]);
    return {
      visits,
      centers: Number(customers?.value ?? 0),
      sales: Number(sales?.value ?? 0),
    };
  } catch {
    return { visits, centers: 0, sales: 0 };
  }
}
