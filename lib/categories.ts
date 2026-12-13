import { getDb } from "./db";
import type { MySqlDatabase } from "./mysql";

export interface Category {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
}

export const MAX_CATEGORY_NAME = 48;

interface CategoryRow {
  id: string;
  name: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  product_count: number;
}

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order),
    productCount: Number(row.product_count),
  };
}

/** Every category, newest-first order preserved by sort_order then name. */
export async function listCategories(): Promise<Category[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT c.id, c.name, c.is_active, c.sort_order, c.created_at,
              COALESCE(p.count, 0) AS product_count
         FROM categories c
         LEFT JOIN (
           SELECT category, COUNT(*) AS count FROM products GROUP BY category
         ) p ON p.category = c.name
        ORDER BY c.sort_order ASC, c.name ASC`,
    )
    .all<CategoryRow>();

  return results.map(mapCategory);
}

/** Names for select lists and the footer. Active-only by default. */
export async function listCategoryNames(activeOnly = true): Promise<string[]> {
  const categories = await listCategories();
  return categories
    .filter((category) => !activeOnly || category.isActive)
    .map((category) => category.name);
}

export function normalizeCategoryName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().replace(/\s+/g, " ").slice(0, MAX_CATEGORY_NAME);
}

export type CategoryMutation =
  | { ok: true; category: Category }
  | { ok: false; error: string; status: number };

export async function createCategory(
  rawName: unknown,
  isActive = true,
): Promise<CategoryMutation> {
  const name = normalizeCategoryName(rawName);
  if (!name) return { ok: false, error: "نام دسته را وارد کنید.", status: 400 };

  const db = await getDb();
  const existing = await db
    .prepare("SELECT id FROM categories WHERE name = ?")
    .bind(name)
    .first<{ id: string }>();
  if (existing) {
    return { ok: false, error: "این دسته از قبل ساخته شده است.", status: 409 };
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO categories (id, name, is_active, sort_order, created_at)
       VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories), ?)`,
    )
    .bind(id, name, isActive ? 1 : 0, new Date().toISOString())
    .run();

  const category = (await listCategories()).find((item) => item.id === id);
  if (!category) {
    return { ok: false, error: "ساخت دسته ناموفق بود.", status: 500 };
  }
  return { ok: true, category };
}

export async function setCategoryActive(
  id: string,
  isActive: boolean,
): Promise<Category | null> {
  const db = await getDb();
  const existing = await db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return null;

  await db
    .prepare("UPDATE categories SET is_active = ? WHERE id = ?")
    .bind(isActive ? 1 : 0, id)
    .run();

  return (await listCategories()).find((item) => item.id === id) ?? null;
}

export type CategoryDeletion =
  | { ok: true }
  | { ok: false; error: string; status: number };

export async function deleteCategory(id: string): Promise<CategoryDeletion> {
  const db = await getDb();
  const category = (await listCategories()).find((item) => item.id === id);
  if (!category) return { ok: false, error: "دسته پیدا نشد.", status: 404 };

  if (category.productCount > 0) {
    return {
      ok: false,
      error: `این دسته ${category.productCount} محصول دارد؛ ابتدا محصولاتش را ویرایش، جابه‌جا یا حذف کنید.`,
      status: 409,
    };
  }

  await db.prepare("DELETE FROM categories WHERE id = ?").bind(id).run();
  return { ok: true };
}

/**
 * Makes sure a product category exists in the list. Saving a product with a
 * hand-typed category adds it automatically instead of losing it from filters.
 */
export async function ensureCategory(rawName: string): Promise<void> {
  const name = normalizeCategoryName(rawName);
  if (!name) return;

  const db = await getDb();
  await ensureCategoryOn(db, name);
}

/**
 * Same insert through the caller's own handle, so a product, its category
 * and its media land in one transaction (or none of them does).
 */
export async function ensureCategoryOn(db: MySqlDatabase, rawName: string): Promise<void> {
  const name = normalizeCategoryName(rawName);
  if (!name) return;

  await db
    .prepare(
      `INSERT INTO categories (id, name, is_active, sort_order, created_at)
       VALUES (?, ?, 1, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories), ?)
       ON CONFLICT(name) DO NOTHING`,
    )
    .bind(crypto.randomUUID(), name, new Date().toISOString())
    .run();
}
