/**
 * Dey2day database schema (SQLite / D1).
 *
 * The two tables requested for the archive:
 *   products — editorial data, baking date, baking history, archive flag
 *   media    — ordered image / video records owned by a product
 *
 * Foreign keys cascade, so deleting a product removes its gallery.
 *
 * Statements are kept separate because D1 `exec()` runs input line by line,
 * while `batch()` runs one prepared statement per entry.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS products (
    id            TEXT PRIMARY KEY,
    slug          TEXT NOT NULL UNIQUE,
    title         TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    category      TEXT NOT NULL,
    baking_date   TEXT,
    baking_history TEXT NOT NULL DEFAULT '',
    ingredients   TEXT NOT NULL DEFAULT '',
    is_archived   INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
    is_featured   INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL UNIQUE,
    is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS media (
    id          TEXT PRIMARY KEY,
    product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type        TEXT NOT NULL CHECK (type IN ('image', 'video')),
    url         TEXT NOT NULL,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  "CREATE INDEX IF NOT EXISTS idx_products_archived ON products(is_archived)",
  "CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)",
  "CREATE INDEX IF NOT EXISTS idx_products_baking_date ON products(baking_date DESC)",
  "CREATE INDEX IF NOT EXISTS idx_media_product ON media(product_id, sort_order)",
];

/** Full schema as one script, kept for reference and local tooling. */
export const SCHEMA_SQL = `${SCHEMA_STATEMENTS.join(";\n\n")};`;
