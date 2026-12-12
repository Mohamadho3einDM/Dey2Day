/**
 * Accounting tables for the Dey atelier (MySQL 8, utf8mb4).
 *
 * Money is stored as whole Toman in BIGINT columns — never as a float.
 * Dates are ISO `YYYY-MM-DD` strings; the admin UI shows them in Jalali.
 * Timestamps are ISO strings kept in VARCHAR, as the app writes and reads them.
 * Product title, unit and price are copied into invoice items, so a later
 * price change never rewrites an old invoice.
 */
/** Columns of the payments table, in insert order. */
export const PAYMENT_COLUMNS: string[] = [
  "id",
  "direction",
  "amount",
  "method",
  "cheque_number",
  "cheque_bank",
  "cheque_owner",
  "cheque_national_id",
  "cheque_date",
  "transfer_card",
  "transfer_tracking",
  "paid_at",
  "invoice_id",
  "customer_id",
  "title",
  "note",
  "created_at",
];

/** Payments DDL, shared with the bootstrap step that creates the table. */
export function paymentsTableSql(name = "payments"): string {
  return `CREATE TABLE IF NOT EXISTS ${name} (
    id                 VARCHAR(64) NOT NULL PRIMARY KEY,
    direction          VARCHAR(8) NOT NULL,
    amount             BIGINT NOT NULL,
    method             VARCHAR(16) NOT NULL DEFAULT 'cash',
    cheque_number      VARCHAR(64) NOT NULL DEFAULT '',
    cheque_bank        VARCHAR(191) NOT NULL DEFAULT '',
    cheque_owner       VARCHAR(191) NOT NULL DEFAULT '',
    cheque_national_id VARCHAR(32) NOT NULL DEFAULT '',
    cheque_date        VARCHAR(32) NOT NULL DEFAULT '',
    transfer_card      VARCHAR(64) NOT NULL DEFAULT '',
    transfer_tracking  VARCHAR(64) NOT NULL DEFAULT '',
    paid_at            VARCHAR(32) NOT NULL,
    invoice_id         VARCHAR(64) NULL,
    customer_id        VARCHAR(64) NULL,
    title              VARCHAR(255) NOT NULL DEFAULT '',
    note               TEXT NOT NULL,
    created_by         VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name    VARCHAR(191) NOT NULL DEFAULT '',
    created_at         VARCHAR(32) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;
}

export const ACCOUNTING_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS customers (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    code       VARCHAR(32) NOT NULL DEFAULT '',
    kind       VARCHAR(16) NOT NULL DEFAULT 'person',
    name       VARCHAR(191) NOT NULL,
    phone      VARCHAR(64) NOT NULL DEFAULT '',
    phone2     VARCHAR(64) NOT NULL DEFAULT '',
    address    TEXT NOT NULL,
    address2   TEXT NOT NULL,
    note       TEXT NOT NULL,
    is_deleted TINYINT(1) NOT NULL DEFAULT 0,
    created_by VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at VARCHAR(32) NOT NULL,
    updated_at VARCHAR(32) NOT NULL,
    INDEX idx_customers_name (name)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS invoices (
    id               VARCHAR(64) NOT NULL PRIMARY KEY,
    number           BIGINT NOT NULL UNIQUE,
    customer_id      VARCHAR(64) NULL,
    customer_name    VARCHAR(191) NOT NULL,
    customer_code    VARCHAR(32) NOT NULL DEFAULT '',
    customer_phone   VARCHAR(64) NOT NULL DEFAULT '',
    issue_date       VARCHAR(32) NOT NULL,
    note             TEXT NOT NULL,
    subtotal         BIGINT NOT NULL DEFAULT 0,
    discount         BIGINT NOT NULL DEFAULT 0,
    tax              BIGINT NOT NULL DEFAULT 0,
    total            BIGINT NOT NULL DEFAULT 0,
    previous_balance BIGINT NOT NULL DEFAULT 0,
    carry_previous   BIGINT NOT NULL DEFAULT 0,
    status           VARCHAR(16) NOT NULL DEFAULT 'issued',
    created_by       VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name  VARCHAR(191) NOT NULL DEFAULT '',
    created_at       VARCHAR(32) NOT NULL,
    updated_at       VARCHAR(32) NOT NULL,
    INDEX idx_invoices_issue_date (issue_date),
    INDEX idx_invoices_status (status),
    INDEX idx_invoices_customer (customer_id),
    CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS invoice_items (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    invoice_id VARCHAR(64) NOT NULL,
    product_id VARCHAR(64) NULL,
    title      VARCHAR(255) NOT NULL,
    unit       VARCHAR(32) NOT NULL DEFAULT 'عدد',
    quantity   DOUBLE NOT NULL DEFAULT 1,
    unit_price BIGINT NOT NULL DEFAULT 0,
    discount   BIGINT NOT NULL DEFAULT 0,
    line_total BIGINT NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    INDEX idx_invoice_items_invoice (invoice_id, sort_order),
    CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  paymentsTableSql(),

  `CREATE TABLE IF NOT EXISTS expenses (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    category   VARCHAR(191) NOT NULL DEFAULT 'سایر',
    amount     BIGINT NOT NULL,
    quantity   INT NOT NULL DEFAULT 1,
    spent_at   VARCHAR(32) NOT NULL,
    method     VARCHAR(16) NOT NULL DEFAULT 'cash',
    source_account   VARCHAR(32) NOT NULL DEFAULT '',
    cheque_number    VARCHAR(64) NOT NULL DEFAULT '',
    cheque_bank      VARCHAR(191) NOT NULL DEFAULT '',
    cheque_owner     VARCHAR(191) NOT NULL DEFAULT '',
    cheque_national_id VARCHAR(32) NOT NULL DEFAULT '',
    cheque_date      VARCHAR(32) NOT NULL DEFAULT '',
    transfer_card_to VARCHAR(64) NOT NULL DEFAULT '',
    attachment_url   VARCHAR(255) NOT NULL DEFAULT '',
    attachment_name  VARCHAR(191) NOT NULL DEFAULT '',
    note       TEXT NOT NULL,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at VARCHAR(32) NOT NULL,
    INDEX idx_expenses_spent_at (spent_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS expense_categories (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    name       VARCHAR(191) NOT NULL UNIQUE,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    number          BIGINT NOT NULL UNIQUE,
    customer_id     VARCHAR(64) NULL,
    customer_name   VARCHAR(191) NOT NULL,
    customer_phone  VARCHAR(64) NOT NULL DEFAULT '',
    recipient_name  VARCHAR(191) NOT NULL DEFAULT '',
    recipient_phone VARCHAR(64) NOT NULL DEFAULT '',
    category        VARCHAR(191) NOT NULL DEFAULT '',
    title           VARCHAR(255) NOT NULL,
    flavor          VARCHAR(191) NOT NULL DEFAULT '',
    weight_grams    INT NOT NULL DEFAULT 0,
    layers          INT NOT NULL DEFAULT 1,
    cake_text       VARCHAR(255) NOT NULL DEFAULT '',
    items           MEDIUMTEXT NOT NULL,
    delivery_date   VARCHAR(32) NOT NULL,
    delivery_time   VARCHAR(16) NOT NULL DEFAULT '',
    order_date      VARCHAR(32) NOT NULL DEFAULT '',
    agreed_price    BIGINT NOT NULL DEFAULT 0,
    discount        BIGINT NOT NULL DEFAULT 0,
    with_tax        TINYINT(1) NOT NULL DEFAULT 0,
    deposit         BIGINT NOT NULL DEFAULT 0,
    deposit_method  VARCHAR(16) NOT NULL DEFAULT 'cash',
    carry_previous  BIGINT NOT NULL DEFAULT 0,
    status          VARCHAR(16) NOT NULL DEFAULT 'registered',
    note            TEXT NOT NULL,
    invoice_id      VARCHAR(64) NULL,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    updated_at      VARCHAR(32) NOT NULL,
    INDEX idx_orders_delivery (delivery_date),
    INDEX idx_orders_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/**
 * One payment can close several invoices, so each part is filed here.
 * It is created after the payments table, because a foreign key points at it.
 */
export const PAYMENT_ALLOCATION_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS payment_allocations (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    payment_id VARCHAR(64) NOT NULL,
    invoice_id VARCHAR(64) NOT NULL,
    amount     BIGINT NOT NULL,
    created_at VARCHAR(32) NOT NULL,
    INDEX idx_payment_allocations_payment (payment_id),
    INDEX idx_payment_allocations_invoice (invoice_id),
    CONSTRAINT fk_alloc_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
    CONSTRAINT fk_alloc_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/**
 * Columns added after the first release. MySQL has no `ADD COLUMN IF NOT
 * EXISTS`, so the bootstrap runs these one by one and ignores "duplicate column".
 */
export const ACCOUNTING_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE customers ADD COLUMN code VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN customer_code VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN category VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN order_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN items MEDIUMTEXT NOT NULL",
  "ALTER TABLE orders ADD COLUMN recipient_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN recipient_phone VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN discount BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE orders ADD COLUMN deposit_method VARCHAR(16) NOT NULL DEFAULT 'cash'",
  "ALTER TABLE orders ADD COLUMN carry_previous BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE invoices ADD COLUMN carry_previous BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE payments ADD COLUMN cheque_number VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_bank VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_owner VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_national_id VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN cheque_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN tax BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE orders ADD COLUMN with_tax TINYINT(1) NOT NULL DEFAULT 0",
  "ALTER TABLE payments ADD COLUMN transfer_card VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN transfer_tracking VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN previous_balance BIGINT NOT NULL DEFAULT 0",
  // Deleting a customer only hides it; invoices and payments keep their rows.
  "ALTER TABLE customers ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0",
  // A customer is a person, a shop or a company, and can have a second phone
  // and a second address.
  "ALTER TABLE customers ADD COLUMN kind VARCHAR(16) NOT NULL DEFAULT 'person'",
  "ALTER TABLE customers ADD COLUMN phone2 VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE customers ADD COLUMN address2 TEXT NOT NULL",
  // Who typed each record, so the owner can see the person behind the data.
  "ALTER TABLE customers ADD COLUMN created_by VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE customers ADD COLUMN created_by_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN created_by VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN created_by_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN created_by VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN created_by_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN created_by VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN created_by_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN created_by VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN created_by_name VARCHAR(191) NOT NULL DEFAULT ''",
  // An expense keeps its count, the account that paid it, cheque and
  // card-to-card details, and a photo or PDF of the receipt.
  "ALTER TABLE expenses ADD COLUMN quantity INT NOT NULL DEFAULT 1",
  "ALTER TABLE expenses ADD COLUMN source_account VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_number VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_bank VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_owner VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_national_id VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN transfer_card_to VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN attachment_url VARCHAR(255) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN attachment_name VARCHAR(191) NOT NULL DEFAULT ''",
];

export const PRODUCT_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE products ADD COLUMN sale_price BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE products ADD COLUMN unit VARCHAR(32) NOT NULL DEFAULT 'عدد'",
  // One product can sell by several units, e.g. «عدد، باکس کوچک، باکس بزرگ».
  "ALTER TABLE products MODIFY COLUMN unit VARCHAR(191) NOT NULL DEFAULT 'عدد'",
  "ALTER TABLE products ADD COLUMN sku VARCHAR(64) NOT NULL DEFAULT ''",
  // Deleting a product only hides it; invoice lines keep their snapshot.
  "ALTER TABLE products ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0",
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
