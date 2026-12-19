import { getDb } from "@/lib/db";
import type { SellableProduct } from "./types";

function parseUnitPrices(raw: string | null | undefined): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) out[key] = Math.round(n);
    }
    return out;
  } catch {
    return {};
  }
}

interface Row {
  id: string;
  title: string;
  category: string;
  unit: string;
  sale_price: number;
  unit_prices: string | null;
  sku: string;
}

/** Active products with their sale price, used by the invoice form. */
export async function listSellableProducts(): Promise<SellableProduct[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, title, category, COALESCE(unit, 'عدد') AS unit,
              COALESCE(sale_price, 0) AS sale_price, unit_prices, COALESCE(sku, '') AS sku
         FROM products
        WHERE is_archived = 0
        ORDER BY title ASC`,
    )
    .all<Row>();

  return results.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    unit: row.unit,
    salePrice: Number(row.sale_price),
    unitPrices: parseUnitPrices(row.unit_prices),
    sku: row.sku,
  }));
}
