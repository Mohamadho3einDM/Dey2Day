import { ensureCategoryOn, listCategories } from "./categories";
import { getDb } from "./db";
import { escapeLike } from "./sql-safety";
import type { MySqlDatabase } from "./mysql";
import type {
  CategoryCount,
  MediaItem,
  Product,
  ProductFilters,
  ProductInput,
} from "./types";

interface ProductRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  baking_date: string | null;
  baking_history: string;
  ingredients: string;
  is_archived: number;
  is_deleted: number;
  is_featured: number;
  sale_price: number;
  unit: string;
  unit_prices: string | null;
  sku: string;
  created_at: string;
  updated_at: string;
}

interface MediaRow {
  id: string;
  product_id: string;
  type: "image" | "video";
  url: string;
  sort_order: number;
}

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

function mapMedia(row: MediaRow): MediaItem {
  return {
    id: row.id,
    productId: row.product_id,
    type: row.type,
    url: row.url,
    sortOrder: Number(row.sort_order),
  };
}

function mapProduct(row: ProductRow, media: MediaItem[]): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    bakingDate: row.baking_date,
    bakingHistory: row.baking_history,
    ingredients: row.ingredients,
    isArchived: Boolean(row.is_archived),
    isDeleted: Boolean(row.is_deleted),
    isFeatured: Boolean(row.is_featured),
    salePrice: Number(row.sale_price ?? 0),
    unitPrices: parseUnitPrices(row.unit_prices),
    unit: row.unit || "عدد",
    sku: row.sku || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    media,
  };
}

async function mediaForProducts(ids: string[]): Promise<Map<string, MediaItem[]>> {
  const db = await getDb();
  return mediaForProductsOn(db, ids);
}

async function mediaForProductsOn(
  db: MySqlDatabase,
  ids: string[],
): Promise<Map<string, MediaItem[]>> {
  const grouped = new Map<string, MediaItem[]>();
  if (ids.length === 0) return grouped;

  const placeholders = ids.map(() => "?").join(", ");
  const { results } = await db
    .prepare(
      `SELECT * FROM media WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, created_at ASC`,
    )
    .bind(...ids)
    .all<MediaRow>();

  for (const row of results) {
    const list = grouped.get(row.product_id) ?? [];
    list.push(mapMedia(row));
    grouped.set(row.product_id, list);
  }
  return grouped;
}

export async function listProducts(filters: ProductFilters = {}): Promise<Product[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  const q = filters.q?.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push("(title LIKE ? ESCAPE '\' OR description LIKE ? ESCAPE '\' OR ingredients LIKE ? ESCAPE '\' OR baking_history LIKE ? ESCAPE '\')");
    params.push(like, like, like, like);
  }

  if (filters.category && filters.category !== "all") {
    where.push("category = ?");
    params.push(filters.category);
  }

  if (!filters.includeInactiveCategories) {
    where.push("category IN (SELECT name FROM categories WHERE is_active = 1)");
  }

  // A deleted product leaves the site, but its row stays for old invoices.
  if (!filters.includeDeleted) where.push("is_deleted = 0");

  if (filters.status === "active") where.push("is_archived = 0");
  if (filters.status === "archived") where.push("is_archived = 1");
  if (filters.featured) where.push("is_featured = 1");

  let sql = "SELECT * FROM products";
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY is_featured DESC, baking_date DESC, created_at DESC";

  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(Math.min(Math.floor(filters.limit), 10000));
  }

  const db = await getDb();
  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<ProductRow>();
  if (results.length === 0) return [];

  const media = await mediaForProducts(results.map((row) => row.id));
  return results.map((row) => mapProduct(row, media.get(row.id) ?? []));
}

/**
 * Active products ranked by units sold in orders. Products with no orders
 * fill the rest of the row, so the section always stays full.
 */
export async function getBestSellers(limit = 6): Promise<Product[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT items FROM orders WHERE status <> 'canceled'")
    .all<{ items: string | null }>();

  const sold = new Map<string, number>();
  for (const row of results) {
    if (!row.items) continue;
    try {
      const parsed: unknown = JSON.parse(row.items);
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (!entry || typeof entry !== "object") continue;
        const item = entry as Record<string, unknown>;
        const productId = typeof item.productId === "string" ? item.productId : "";
        if (!productId) continue;
        const quantity = Number(item.quantity) || 0;
        sold.set(productId, (sold.get(productId) ?? 0) + quantity);
      }
    } catch {
      // A broken line must not break the home page.
    }
  }

  const active = await listProducts({ status: "active" });
  return [...active]
    .sort((a, b) => (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0))
    .slice(0, limit);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return getProductBy("slug", slug, false);
}

/** Admin lookups still find a deleted product, so it can be restored. */
export async function getProductById(id: string): Promise<Product | null> {
  return getProductBy("id", id, true);
}

/** Same admin lookup through the caller's own handle (transaction reads). */
async function getProductByIdOn(db: MySqlDatabase, id: string): Promise<Product | null> {
  const row = await db
    .prepare("SELECT * FROM products WHERE id = ?")
    .bind(id)
    .first<ProductRow>();
  if (!row) return null;
  const media = await mediaForProductsOn(db, [row.id]);
  return mapProduct(row, media.get(row.id) ?? []);
}

async function getProductBy(
  column: "id" | "slug",
  value: string,
  includeDeleted: boolean,
): Promise<Product | null> {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT * FROM products WHERE ${column} = ?${includeDeleted ? "" : " AND is_deleted = 0"}`,
    )
    .bind(value)
    .first<ProductRow>();
  if (!row) return null;

  const media = await mediaForProducts([row.id]);
  return mapProduct(row, media.get(row.id) ?? []);
}

/** Public categories: only the ones the owner has left active. */
export async function getCategories(): Promise<CategoryCount[]> {
  const categories = await listCategories();
  return categories
    .filter((category) => category.isActive)
    .map((category) => ({ category: category.name, count: category.productCount }));
}

export async function getArchiveStats() {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN is_archived = 1 THEN 1 ELSE 0 END), 0) AS archived,
         COALESCE(SUM(CASE WHEN is_archived = 0 THEN 1 ELSE 0 END), 0) AS active,
         COALESCE(SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END), 0) AS featured
       FROM products
       WHERE is_deleted = 0`,
    )
    .first<{ total: number; archived: number; active: number; featured: number }>();

  const mediaRow = await db
    .prepare("SELECT COUNT(*) AS media FROM media")
    .first<{ media: number }>();

  return {
    total: Number(row?.total ?? 0),
    archived: Number(row?.archived ?? 0),
    active: Number(row?.active ?? 0),
    featured: Number(row?.featured ?? 0),
    media: Number(mediaRow?.media ?? 0),
  };
}

async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const db = await getDb();
  return uniqueSlugOn(db, base, exceptId);
}

async function uniqueSlugOn(
  db: MySqlDatabase,
  base: string,
  exceptId?: string,
): Promise<string> {
  let candidate = base;
  let attempt = 2;

  for (;;) {
    const existing = await db
      .prepare("SELECT id FROM products WHERE slug = ? AND id <> ?")
      .bind(candidate, exceptId ?? "")
      .first<{ id: string }>();
    if (!existing) return candidate;
    candidate = `${base}-${attempt}`;
    attempt += 1;
  }
}

function mediaStatements(db: MySqlDatabase, productId: string, media: ProductInput["media"]) {
  return media.map((item, index) =>
    db
      .prepare(
        "INSERT INTO media (id, product_id, type, url, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(
        crypto.randomUUID(),
        productId,
        item.type,
        item.url,
        index,
        new Date().toISOString(),
      ),
  );
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    // Category first, then the product and its media: if the product write
    // fails, the category insert rolls back with it.
    await ensureCategoryOn(tx, input.category);
    const slug = await uniqueSlugOn(tx, input.slug);

    await tx.batch([
      tx
        .prepare(
          `INSERT INTO products
             (id, slug, title, description, category, baking_date, baking_history,
              ingredients, is_archived, is_featured, sale_price, unit_prices, unit, sku,
              created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          slug,
          input.title,
          input.description,
          input.category,
          input.bakingDate,
          input.bakingHistory,
          input.ingredients,
          input.isArchived ? 1 : 0,
          input.isFeatured ? 1 : 0,
          input.salePrice,
          JSON.stringify(input.unitPrices ?? {}),
          input.unit,
          input.sku,
          now,
          now,
        ),
      ...mediaStatements(tx, id, input.media),
    ]);

    const created = await getProductByIdOn(tx, id);
    if (!created) throw new Error("محصول ساخته شد اما بازیابی نشد.");
    return created;
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product | null> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const existing = await tx
      .prepare("SELECT id FROM products WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string }>();
    if (!existing) return null;

    await ensureCategoryOn(tx, input.category);
    const slug = await uniqueSlugOn(tx, input.slug, id);
    const now = new Date().toISOString();

    await tx.batch([
      tx
        .prepare(
          `UPDATE products SET
             slug = ?, title = ?, description = ?, category = ?, baking_date = ?,
             baking_history = ?, ingredients = ?, is_archived = ?, is_featured = ?,
             sale_price = ?, unit_prices = ?, unit = ?, sku = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          slug,
          input.title,
          input.description,
          input.category,
          input.bakingDate,
          input.bakingHistory,
          input.ingredients,
          input.isArchived ? 1 : 0,
          input.isFeatured ? 1 : 0,
          input.salePrice,
          JSON.stringify(input.unitPrices ?? {}),
          input.unit,
          input.sku,
          now,
          id,
        ),
      tx.prepare("DELETE FROM media WHERE product_id = ?").bind(id),
      ...mediaStatements(tx, id, input.media),
    ]);

    return getProductByIdOn(tx, id);
  });
}

export async function setArchived(id: string, isArchived: boolean): Promise<Product | null> {
  const db = await getDb();
  await db
    .prepare("UPDATE products SET is_archived = ?, updated_at = ? WHERE id = ?")
    .bind(isArchived ? 1 : 0, new Date().toISOString(), id)
    .run();
  return getProductById(id);
}

/**
 * Hides a product or brings it back. The row is never dropped, because old
 * invoice lines and orders point at it and must keep working.
 */
export async function setDeleted(id: string, isDeleted: boolean): Promise<Product | null> {
  const db = await getDb();
  await db
    .prepare("UPDATE products SET is_deleted = ?, updated_at = ? WHERE id = ?")
    .bind(isDeleted ? 1 : 0, new Date().toISOString(), id)
    .run();
  return getProductById(id);
}

export async function deleteProduct(id: string): Promise<boolean> {
  return (await setDeleted(id, true)) !== null;
}
