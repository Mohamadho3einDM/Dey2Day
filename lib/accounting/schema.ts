/**
 * Accounting tables for the Dey atelier (SQLite / Cloudflare D1).
 *
 * Money is stored as whole Toman in INTEGER columns — never as a float.
 * Dates are ISO `YYYY-MM-DD` strings; the admin UI shows them in Jalali.
 * Product title, unit and price are copied into invoice items, so a later
 * price change never rewrites an old invoice.
 */
export const ACCOUNTING_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS customers (
    id         TEXT PRIMARY KEY,
    code       TEXT NOT NULL DEFAULT '',
    name       TEXT NOT NULL,
    phone      TEXT NOT NULL DEFAULT '',
    address    TEXT NOT NULL DEFAULT '',
    note       TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id             TEXT PRIMARY KEY,
    number         INTEGER NOT NULL UNIQUE,
    customer_id    TEXT REFERENCES customers(id) ON DELETE SET NULL,
    customer_name  TEXT NOT NULL,
    customer_code  TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    issue_date     TEXT NOT NULL,
    note           TEXT NOT NULL DEFAULT '',
    subtotal       INTEGER NOT NULL DEFAULT 0,
    discount       INTEGER NOT NULL DEFAULT 0,
    total          INTEGER NOT NULL DEFAULT 0,
    status         TEXT NOT NULL DEFAULT 'issued'
                   CHECK (status IN ('draft', 'issued', 'debt', 'settled', 'canceled')),
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS invoice_items (
    id          TEXT PRIMARY KEY,
    invoice_id  TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id  TEXT,
    title       TEXT NOT NULL,
    unit        TEXT NOT NULL DEFAULT 'عدد',
    quantity    REAL NOT NULL DEFAULT 1,
    unit_price  INTEGER NOT NULL DEFAULT 0,
    discount    INTEGER NOT NULL DEFAULT 0,
    line_total  INTEGER NOT NULL DEFAULT 0,
    sort_order  INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id          TEXT PRIMARY KEY,
    direction   TEXT NOT NULL CHECK (direction IN ('in', 'out')),
    amount      INTEGER NOT NULL CHECK (amount > 0),
    method      TEXT NOT NULL DEFAULT 'cash'
                CHECK (method IN ('cash', 'card', 'transfer', 'cheque', 'other')),
    cheque_number      TEXT NOT NULL DEFAULT '',
    cheque_bank        TEXT NOT NULL DEFAULT '',
    cheque_owner       TEXT NOT NULL DEFAULT '',
    cheque_national_id TEXT NOT NULL DEFAULT '',
    paid_at     TEXT NOT NULL,
    invoice_id  TEXT REFERENCES invoices(id) ON DELETE SET NULL,
    customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
    title       TEXT NOT NULL DEFAULT '',
    note        TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    category   TEXT NOT NULL DEFAULT 'سایر',
    amount     INTEGER NOT NULL,
    spent_at   TEXT NOT NULL,
    method     TEXT NOT NULL DEFAULT 'cash',
    note       TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS expense_categories (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id             TEXT PRIMARY KEY,
    number         INTEGER NOT NULL UNIQUE,
    customer_id    TEXT,
    customer_name  TEXT NOT NULL,
    customer_phone TEXT NOT NULL DEFAULT '',
    recipient_name TEXT NOT NULL DEFAULT '',
    recipient_phone TEXT NOT NULL DEFAULT '',
    category       TEXT NOT NULL DEFAULT '',
    title          TEXT NOT NULL,
    flavor         TEXT NOT NULL DEFAULT '',
    weight_grams   INTEGER NOT NULL DEFAULT 0,
    layers         INTEGER NOT NULL DEFAULT 1,
    cake_text      TEXT NOT NULL DEFAULT '',
    items          TEXT NOT NULL DEFAULT '[]',
    delivery_date  TEXT NOT NULL,
    delivery_time  TEXT NOT NULL DEFAULT '',
    order_date     TEXT NOT NULL DEFAULT '',
    agreed_price   INTEGER NOT NULL DEFAULT 0,
    discount       INTEGER NOT NULL DEFAULT 0,
    deposit        INTEGER NOT NULL DEFAULT 0,
    deposit_method TEXT NOT NULL DEFAULT 'cash',
    status         TEXT NOT NULL DEFAULT 'registered'
                   CHECK (status IN ('registered', 'confirmed', 'preparing', 'ready',
                                     'delivered', 'settled', 'canceled')),
    note           TEXT NOT NULL DEFAULT '',
    invoice_id     TEXT,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  "CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name)",
  "CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON invoices(issue_date DESC)",
  "CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status)",
  "CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id)",
  "CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id, sort_order)",
  "CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id)",
  "CREATE INDEX IF NOT EXISTS idx_expenses_spent_at ON expenses(spent_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_orders_delivery ON orders(delivery_date)",
  "CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)",
];

/**
 * Columns added to the archive table for selling products. SQLite has no
 * `ADD COLUMN IF NOT EXISTS`, so the bootstrap runs these one by one and
 * ignores "duplicate column name".
 */
/**
 * Columns added after the first accounting release: a customer code so the
 * owner can file a fixed customer, and a copy of that code on the invoice.
 */
export const ACCOUNTING_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE customers ADD COLUMN code TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN customer_code TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN category TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN order_date TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN items TEXT NOT NULL DEFAULT '[]'",
  "ALTER TABLE orders ADD COLUMN recipient_name TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN recipient_phone TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE orders ADD COLUMN deposit_method TEXT NOT NULL DEFAULT 'cash'",
  "ALTER TABLE payments ADD COLUMN cheque_number TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_bank TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_owner TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_national_id TEXT NOT NULL DEFAULT ''",
];

export const PRODUCT_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE products ADD COLUMN sale_price INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE products ADD COLUMN unit TEXT NOT NULL DEFAULT 'عدد'",
  "ALTER TABLE products ADD COLUMN sku TEXT NOT NULL DEFAULT ''",
];

/** Starting expense buckets; the owner can add more from the expenses page. */
export const DEFAULT_EXPENSE_CATEGORIES = [
  "مواد اولیه",
  "بسته‌بندی",
  "حمل و ارسال",
  "حقوق",
  "اجاره",
  "قبوض",
  "تبلیغات",
  "سایر",
];
