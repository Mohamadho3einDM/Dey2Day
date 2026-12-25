import type { MySqlDatabase, MySqlStatement } from "./mysql";
import {
  ACCOUNTING_COLUMN_UPGRADES,
  ACCOUNTING_STATEMENTS,
  DEFAULT_EXPENSE_CATEGORIES,
  PAYMENT_ALLOCATION_STATEMENTS,
  PAYMENT_COLUMNS,
  PRODUCT_COLUMN_UPGRADES,
  SOURCE_CARD_COLUMN_UPGRADES,
  SOURCE_CARD_STATEMENTS,
  paymentsTableSql,
  upgradeAccountingIntegrity,
} from "./accounting/schema";
import { getEnv } from "./cloudflare";
import { FEEDBACK_STATEMENTS } from "./feedback-table";
import { COOKITO_COLUMN_UPGRADES, COOKITO_STATEMENTS } from "./cookito-table";
import { SCRATCH_COLUMN_UPGRADES, SCRATCH_STATEMENTS } from "./scratch-table";
import { WAREHOUSE_STATEMENTS } from "./accounting/warehouse-schema";
import { ATTENDANCE_STATEMENTS } from "./attendance-table";
import { SCHEMA_STATEMENTS } from "./schema";
import { SEED_PRODUCTS } from "./seed-data";
import { USER_STATEMENTS, USER_COLUMN_UPGRADES } from "./users-table";
import { slugify } from "./validation";

let ready: Promise<MySqlDatabase> | null = null;

/** Adds the selling columns to an archive table that predates them. */
async function upgradeProductColumns(DB: MySqlDatabase): Promise<void> {
  for (const sql of PRODUCT_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column already exists on this database.
    }
  }
}

/** Adds the customer-code columns to an accounting database that predates them. */
async function upgradeAccountingColumns(DB: MySqlDatabase): Promise<void> {
  for (const sql of ACCOUNTING_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column already exists on this database.
    }
  }
}

/**
 * Rebuilds a payments table whose method CHECK predates «cheque».
 * SQLite cannot alter a CHECK constraint, so the rows move to a new table.
 */
async function rebuildPaymentsMethodCheck(DB: MySqlDatabase): Promise<void> {
  const row = await DB.prepare("SHOW CREATE TABLE payments").first<Record<string, string>>();
  const ddl = row ? Object.values(row).join(" ") : "";
  // Only an old SQLite-shaped table carries a CHECK; the MySQL schema does not.
  // Without this guard the table was rebuilt on every boot, which loses rows.
  if (!ddl || !/\bCHECK\b/i.test(ddl) || ddl.includes("'cheque'")) return;

  const columns = PAYMENT_COLUMNS.join(", ");
  await DB.batch([
    DB.prepare("DROP TABLE IF EXISTS payment_allocations"),
    DB.prepare("DROP TABLE IF EXISTS payments_rebuilt"),
    DB.prepare(paymentsTableSql("payments_rebuilt")),
    DB.prepare(`INSERT INTO payments_rebuilt (${columns}) SELECT ${columns} FROM payments`),
    DB.prepare("DROP TABLE payments"),
    DB.prepare("ALTER TABLE payments_rebuilt RENAME TO payments"),
    DB.prepare("CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at DESC)"),
    DB.prepare("CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id)"),
  ]);
}

/**
 * Rewrites an old product slug that holds Persian letters into a Latin slug.
 * The host breaks a Persian path, so those products used to answer 404.
 */
async function normalizeProductSlugs(DB: MySqlDatabase): Promise<void> {
  const { results } = await DB.prepare("SELECT id, slug FROM products").all<{
    id: string;
    slug: string;
  }>();
  const taken = new Set(results.map((row) => row.slug));
  const statements: MySqlStatement[] = [];

  for (const row of results) {
    if (/^[a-z0-9-]+$/.test(row.slug)) continue;
    const base = slugify(row.slug) || `product-${row.id.slice(0, 8)}`;
    let candidate = base;
    let attempt = 2;
    while (taken.has(candidate)) candidate = `${base}-${attempt++}`;
    taken.delete(row.slug);
    taken.add(candidate);
    statements.push(
      DB.prepare("UPDATE products SET slug = ? WHERE id = ?").bind(candidate, row.id),
    );
  }

  if (statements.length > 0) await DB.batch(statements);
}

/** Gives every fixed customer of an older database a stable C-1001 style code. */
async function backfillCustomerCodes(DB: MySqlDatabase): Promise<void> {
  const { results } = await DB.prepare(
    "SELECT id, code FROM customers WHERE code = '' OR code IS NULL ORDER BY created_at ASC, name ASC",
  ).all<{ id: string; code: string | null }>();
  if (results.length === 0) return;

  const max = await DB.prepare(
    "SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS SIGNED)), 1000) AS next FROM customers WHERE code LIKE 'C-%'",
  ).first<{ next: number }>();
  let next = Number(max?.next ?? 1000) + 1;

  await DB.batch(
    results.map((row) =>
      DB.prepare("UPDATE customers SET code = ? WHERE id = ?").bind(
        `C-${next++}`,
        row.id,
      ),
    ),
  );
}

/** Copies the customer code onto old invoices that were filed before codes existed. */
async function backfillInvoiceCustomerCodes(DB: MySqlDatabase): Promise<void> {
  await DB.prepare(
    `UPDATE invoices
        SET customer_code = COALESCE((SELECT c.code FROM customers c WHERE c.id = invoices.customer_id), '')
      WHERE (customer_code = '' OR customer_code IS NULL) AND customer_id IS NOT NULL`,
  ).run();
}

/** Fills the order date of older orders from the day they were saved. */
async function backfillOrderDates(DB: MySqlDatabase): Promise<void> {
  await DB.prepare(
    "UPDATE orders SET order_date = SUBSTR(created_at, 1, 10) WHERE order_date = '' OR order_date IS NULL",
  ).run();
}

async function seedExpenseCategories(DB: MySqlDatabase): Promise<void> {
  const row = await DB.prepare("SELECT COUNT(*) AS count FROM expense_categories").first<{
    count: number;
  }>();
  if (row && Number(row.count) > 0) return;

  await DB.batch(
    DEFAULT_EXPENSE_CATEGORIES.map((name, index) =>
      DB.prepare("INSERT OR IGNORE INTO expense_categories (id, name, sort_order) VALUES (?, ?, ?)").bind(
        crypto.randomUUID(),
        name,
        index + 1,
      ),
    ),
  );
}

/** Adds a category row for any product category that is not listed yet. */
async function syncCategories(DB: MySqlDatabase): Promise<void> {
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

  const statements: MySqlStatement[] = [];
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

async function bootstrap(): Promise<MySqlDatabase> {
  const { DB } = await getEnv();

  await DB.batch(SCHEMA_STATEMENTS.map((sql) => DB.prepare(sql)));
  await upgradeProductColumns(DB);
  await normalizeProductSlugs(DB);
  await DB.batch(ACCOUNTING_STATEMENTS.map((sql) => DB.prepare(sql)));
  await upgradeAccountingColumns(DB);
  await DB.batch(USER_STATEMENTS.map((sql) => DB.prepare(sql)));
  for (const sql of USER_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column already exists on this database.
    }
  }
  await rebuildPaymentsMethodCheck(DB);
  await DB.batch(PAYMENT_ALLOCATION_STATEMENTS.map((sql) => DB.prepare(sql)));
  await DB.batch(SOURCE_CARD_STATEMENTS.map((sql) => DB.prepare(sql)));
  for (const sql of SOURCE_CARD_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column already exists on this database.
    }
  }
  await DB.batch(WAREHOUSE_STATEMENTS.map((sql) => DB.prepare(sql)));
  await DB.batch(ATTENDANCE_STATEMENTS.map((sql) => DB.prepare(sql)));
  await DB.batch(FEEDBACK_STATEMENTS.map((sql) => DB.prepare(sql)));
  await DB.batch(COOKITO_STATEMENTS.map((sql) => DB.prepare(sql)));
  for (const sql of COOKITO_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column already exists on this database.
    }
  }
  await DB.batch(SCRATCH_STATEMENTS.map((sql) => DB.prepare(sql)));
  for (const sql of SCRATCH_COLUMN_UPGRADES) {
    try {
      await DB.prepare(sql).run();
    } catch {
      // The column or index already exists on this database.
    }
  }
  // Give older notes an owner so per-user isolation keeps working.
  try {
    await DB.prepare(
      "UPDATE scratch_notes SET owner_key = CONCAT('p:', created_by) WHERE owner_key = '' OR owner_key IS NULL",
    ).run();
    const { results: users } = await DB.prepare(
      "SELECT id, name FROM admin_users",
    ).all<{ id: string; name: string }>();
    for (const user of users) {
      await DB.prepare(
        "UPDATE scratch_notes SET owner_key = ? WHERE owner_key = ?",
      )
        .bind(`u:${user.id}`, `p:${user.name}`)
        .run();
    }
  } catch {
    // Backfill is best-effort; an empty table or missing column is fine.
  }
  // FKs, CHECKs, the unique customer code and the number sequences. Safe to
  // run on every boot: each step checks first, so nothing is rebuilt twice.
  await upgradeAccountingIntegrity(DB);
  await backfillCustomerCodes(DB);
  await backfillInvoiceCustomerCodes(DB);
  await backfillOrderDates(DB);
  await seedExpenseCategories(DB);

  const row = await DB.prepare("SELECT COUNT(*) AS count FROM products").first<{
    count: number;
  }>();
  if (row && Number(row.count) > 0) {
    await syncCategories(DB);
    return DB;
  }

  const statements: MySqlStatement[] = [];
  for (const product of SEED_PRODUCTS) {
    statements.push(
      DB.prepare(
        `INSERT OR IGNORE INTO products
           (id, slug, title, description, category, baking_date, baking_history,
            ingredients, is_archived, is_featured, sale_price, unit, sku,
            created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        product.salePrice ?? 0,
        product.unit ?? "عدد",
        product.sku ?? "",
        product.createdAt,
        product.createdAt,
      ),
    );

    product.media.forEach((item, index) => {
      statements.push(
        DB.prepare(
          "INSERT OR IGNORE INTO media (id, product_id, type, url, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        ).bind(
          `${product.id}-m${index + 1}`,
          product.id,
          item.type,
          item.url,
          index,
          product.createdAt,
        ),
      );
    });
  }

  await DB.batch(statements);
  await syncCategories(DB);
  return DB;
}

/** Lazily prepares the schema and seeds the archive once per worker isolate. */
export async function getDb(): Promise<MySqlDatabase> {
  if (!ready) {
    const pending = bootstrap();
    ready = pending;
    pending.catch(() => {
      ready = null;
    });
  }
  return ready;
}
