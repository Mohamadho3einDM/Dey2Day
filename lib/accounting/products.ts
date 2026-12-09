import { getDb } from "@/lib/db";
import type { SellableProduct } from "./types";

interface Row {
  id: string;
  title: string;
  category: string;
  unit: string;
  sale_price: number;
  sku: string;
}

/** Active products with their sale price, used by the invoice form. */
export async function listSellableProducts(): Promise<SellableProduct[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, title, category, COALESCE(unit, 'عدد') AS unit,
              COALESCE(sale_price, 0) AS sale_price, COALESCE(sku, '') AS sku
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
    sku: row.sku,
  }));
}
