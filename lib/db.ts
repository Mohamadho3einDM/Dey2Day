import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { getEnv } from "./cloudflare";
import { SCHEMA_STATEMENTS } from "./schema";
import { SEED_PRODUCTS } from "./seed-data";

let ready: Promise<D1Database> | null = null;

/** Adds a category row for any product category that is not listed yet. */
async function syncCategories(DB: D1Database): Promise<void> {
  const [{ results: categories }, { results: products }] = await Promise.all([
    DB.prepare("SELECT name, sort_order FROM categories").all<{
      name: string;
      sort_order: number;
    }>(),
    DB.prepare("SELECT DISTINCT category FROM products")
      .all<{ category: string }>(),
  ]);

  const known = new Set(categories.map((row) => row.name));
  let order = categories.reduce((max, row) => Math.max(max, Number(row.sort_order)), 0);

  const statements: D1PreparedStatement[] = [];
  for (const { category } of products) {
    if (!category || known.has(category)) continue;
    order += 1;
    known.add(category);
    statements.push(
      DB.prepare(
        "INSERT OR IGNORE INTO categories (id, name, is_active, sort_order, created_at) VALUES (?, ?, 1, ?, ?)",
      ).bind(crypto.randomUUID(), category, order, new Date().toISOString()),
    );
  }

  if (statements.length > 0) await DB.batch(statements);
}

async function bootstrap(): Promise<D1Database> {
  const { DB } = await getEnv();

  await DB.batch(SCHEMA_STATEMENTS.map((sql) => DB.prepare(sql)));

  const row = await DB.prepare("SELECT COUNT(*) AS count FROM products").first<{
    count: number;
  }>();
  if (row && Number(row.count) > 0) {
    await syncCategories(DB);
    return DB;
  }

  const statements: D1PreparedStatement[] = [];
  for (const product of SEED_PRODUCTS) {
    statements.push(
      DB.prepare(
        `INSERT OR IGNORE INTO products
           (id, slug, title, description, category, baking_date, baking_history,
            ingredients, is_archived, is_featured, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        product.id,
        product.slug,
        product.title,
        product.description,
        product.category,
        product.bakingDate,
        product.bakingHistory,
        product.ingredients,
        product.isArchived ? 1 : 0,
        product.isFeatured ? 1 : 0,
        product.createdAt,
        product.createdAt,
      ),
    );

    product.media.forEach((item, index) => {
      statements.push(
        DB.prepare(
          "INSERT OR IGNORE INTO media (id, product_id, type, url, sort_order) VALUES (?, ?, ?, ?, ?)",
        ).bind(`${product.id}-m${index + 1}`, product.id, item.type, item.url, index),
      );
    });
  }

  await DB.batch(statements);
  await syncCategories(DB);
  return DB;
}

/** Lazily prepares the schema and seeds the archive once per worker isolate. */
export async function getDb(): Promise<D1Database> {
  if (!ready) {
    const pending = bootstrap();
    ready = pending;
    pending.catch(() => {
      ready = null;
    });
  }
  return ready;
}
