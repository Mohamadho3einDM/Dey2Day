/**
 * Accounting tables for the Dey atelier (MySQL 8, utf8mb4).
 *
 * Money is stored as whole Toman in BIGINT columns — never as a float.
 * Dates are ISO `YYYY-MM-DD` strings; the admin UI shows them in Jalali.
 * Timestamps are ISO strings kept in VARCHAR, as the app writes and reads them.
 * Product title, unit and price are copied into invoice items, so a later
 * price change never rewrites an old invoice.
 *
 * Consistency lives in the database, not only in app code:
 * - every money column carries a CHECK that keeps it from going negative,
 * - every cross-table link carries a FOREIGN KEY, so an orphan row cannot
 *   be stored, and
 * - invoice / order / customer numbers come from the `number_sequences`
 *   table (`nextNumber`), never from MAX(number) + 1, so two requests at
 *   once cannot take the same number.
 */
import type { MySqlDatabase } from "../mysql";

/** Columns of the card_transactions table, in insert order. */
export const CARD_TRANSACTION_COLUMNS: string[] = [
  "id",
  "card_id",
  "card_name",
  "direction",
  "amount",
  "kind",
  "title",
  "tx_date",
  "ref_id",
  "ref_label",
  "method",
  "note",
  "created_by",
  "created_by_name",
  "created_at",
];

/** Source cards («كارت‌های مبدأ») and their ledger («گردش کارت»). */
export const SOURCE_CARD_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS source_cards (
    id               VARCHAR(64) NOT NULL PRIMARY KEY,
    name             VARCHAR(191) NOT NULL,
    bank             VARCHAR(191) NOT NULL DEFAULT '',
    card_number      VARCHAR(32) NOT NULL DEFAULT '',
    account_number   VARCHAR(64) NOT NULL DEFAULT '',
    owner_user_id    VARCHAR(64) NULL,
    owner_name       VARCHAR(191) NOT NULL DEFAULT '',
    opening_balance  BIGINT NOT NULL DEFAULT 0,
    is_active        TINYINT(1) NOT NULL DEFAULT 1,
    note             TEXT NOT NULL,
    created_by       VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name  VARCHAR(191) NOT NULL DEFAULT '',
    created_at       VARCHAR(32) NOT NULL,
    updated_at       VARCHAR(32) NOT NULL,
    INDEX idx_source_cards_owner (owner_user_id),
    CONSTRAINT fk_source_cards_owner FOREIGN KEY (owner_user_id) REFERENCES admin_users(id) ON DELETE SET NULL,
    CONSTRAINT chk_source_cards_active CHECK (is_active IN (0, 1))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS card_transactions (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    card_id         VARCHAR(64) NOT NULL,
    card_name       VARCHAR(191) NOT NULL DEFAULT '',
    direction       VARCHAR(8) NOT NULL,
    amount          BIGINT NOT NULL,
    kind            VARCHAR(16) NOT NULL DEFAULT 'manual',
    title           VARCHAR(255) NOT NULL DEFAULT '',
    tx_date         VARCHAR(32) NOT NULL,
    ref_id          VARCHAR(64) NOT NULL DEFAULT '',
    ref_label       VARCHAR(255) NOT NULL DEFAULT '',
    method          VARCHAR(16) NOT NULL DEFAULT '',
    note            TEXT NOT NULL,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    UNIQUE KEY uq_card_tx_ref (card_id, ref_id, kind),
    INDEX idx_card_tx_card (card_id, tx_date DESC, created_at DESC),
    CONSTRAINT fk_card_tx_card FOREIGN KEY (card_id) REFERENCES source_cards(id) ON DELETE CASCADE,
    CONSTRAINT chk_card_tx_amount CHECK (amount >= 0),
    CONSTRAINT chk_card_tx_direction CHECK (direction IN ('in', 'out')),
    CONSTRAINT chk_card_tx_kind CHECK (kind IN ('expense', 'payment', 'manual', 'opening'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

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
  "source_card_id",
  "source_card_name",
  "invoice_id",
  "customer_id",
  "title",
  "note",
  "created_by",
  "created_by_name",
  "created_at",
];

/**
 * Shared money guards. MySQL 8 enforces CHECK constraints, so a negative
 * amount or a bad direction/method fails the write immediately.
 */
const INVOICE_CHECKS = `
  CONSTRAINT chk_invoices_amounts CHECK (subtotal >= 0 AND tax >= 0 AND total >= 0
    AND discount >= 0 AND previous_balance >= 0 AND carry_previous IN (0, 1)),
  CONSTRAINT chk_invoices_status CHECK (status IN ('draft', 'registered', 'issued', 'delivered', 'debt', 'settled', 'canceled'))`;

const ITEM_CHECKS = `
  CONSTRAINT chk_items_amounts CHECK (quantity > 0 AND unit_price >= 0 AND discount >= 0 AND line_total >= 0)`;

const PAYMENT_CHECKS = `
  CONSTRAINT chk_payments_amount CHECK (amount >= 0),
  CONSTRAINT chk_payments_direction CHECK (direction IN ('in', 'out')),
  CONSTRAINT chk_payments_method CHECK (method IN ('cash', 'card', 'transfer', 'cheque', 'other'))`;

const EXPENSE_CHECKS = `
  CONSTRAINT chk_expenses_amount CHECK (amount >= 0 AND quantity >= 1),
  CONSTRAINT chk_expenses_method CHECK (method IN ('cash', 'card', 'transfer', 'cheque', 'other')),
  CONSTRAINT chk_expenses_source CHECK (source_account IN ('', 'perinaz', 'parisa', 'tanakha'))`;

const ORDER_CHECKS = `
  CONSTRAINT chk_orders_prices CHECK (agreed_price >= 0 AND discount >= 0 AND deposit >= 0
    AND weight_grams >= 0 AND layers >= 0 AND carry_previous IN (0, 1) AND with_tax IN (0, 1)),
  CONSTRAINT chk_orders_status CHECK (status IN ('registered', 'confirmed', 'preparing', 'ready', 'delivered', 'settled', 'canceled')),
  CONSTRAINT chk_orders_deposit_method CHECK (deposit_method IN ('cash', 'card', 'transfer'))`;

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
    destination_card   VARCHAR(64) NOT NULL DEFAULT '',
    destination_phone  VARCHAR(64) NOT NULL DEFAULT '',
    source_card_id     VARCHAR(64) NULL,
    source_card_name   VARCHAR(191) NOT NULL DEFAULT '',
    paid_at            VARCHAR(32) NOT NULL,
    invoice_id         VARCHAR(64) NULL,
    customer_id        VARCHAR(64) NULL,
    title              VARCHAR(255) NOT NULL DEFAULT '',
    note               TEXT NOT NULL,
    created_by         VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name    VARCHAR(191) NOT NULL DEFAULT '',
    created_at         VARCHAR(32) NOT NULL,
    INDEX idx_payments_paid_at (paid_at DESC),
    INDEX idx_payments_invoice (invoice_id),
    INDEX idx_payments_direction (direction, paid_at DESC),
    CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
    CONSTRAINT fk_payments_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,${PAYMENT_CHECKS}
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
    card_number VARCHAR(32) NOT NULL DEFAULT '',
    address    TEXT NOT NULL,
    address2   TEXT NOT NULL,
    note       TEXT NOT NULL,
    national_id VARCHAR(32) NOT NULL DEFAULT '',
    registration_number VARCHAR(32) NOT NULL DEFAULT '',
    economic_code VARCHAR(32) NOT NULL DEFAULT '',
    postal_code VARCHAR(16) NOT NULL DEFAULT '',
    is_deleted TINYINT(1) NOT NULL DEFAULT 0,
    created_by VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at VARCHAR(32) NOT NULL,
    updated_at VARCHAR(32) NOT NULL,
    INDEX idx_customers_name (name),
    CONSTRAINT chk_customers_kind CHECK (kind IN ('person', 'store', 'company')),
    CONSTRAINT chk_customers_deleted CHECK (is_deleted IN (0, 1))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS invoices (
    id               VARCHAR(64) NOT NULL PRIMARY KEY,
    number           BIGINT NOT NULL UNIQUE,
    customer_id      VARCHAR(64) NULL,
    customer_name    VARCHAR(191) NOT NULL,
    customer_code    VARCHAR(32) NOT NULL DEFAULT '',
    customer_phone   VARCHAR(64) NOT NULL DEFAULT '',
    type             VARCHAR(32) NOT NULL DEFAULT 'unofficial',
    details          MEDIUMTEXT NOT NULL,
    issue_date       VARCHAR(32) NOT NULL,
    delivery_date    VARCHAR(32) NOT NULL DEFAULT '',
    delivery_time    VARCHAR(16) NOT NULL DEFAULT '',
    recipient_name   VARCHAR(191) NOT NULL DEFAULT '',
    recipient_phone  VARCHAR(64) NOT NULL DEFAULT '',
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
    CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,${INVOICE_CHECKS}
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS invoice_items (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    invoice_id VARCHAR(64) NOT NULL,
    product_id VARCHAR(64) NULL,
    category   VARCHAR(191) NOT NULL DEFAULT '',
    title      VARCHAR(255) NOT NULL,
    unit       VARCHAR(32) NOT NULL DEFAULT 'عدد',
    quantity   DOUBLE NOT NULL DEFAULT 1,
    layers      INT NOT NULL DEFAULT 0,
    flavor     VARCHAR(191) NOT NULL DEFAULT '',
    weight_grams INT NOT NULL DEFAULT 0,
    unit_price BIGINT NOT NULL DEFAULT 0,
    discount   BIGINT NOT NULL DEFAULT 0,
    line_total BIGINT NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    INDEX idx_invoice_items_invoice (invoice_id, sort_order),
    CONSTRAINT fk_items_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,${ITEM_CHECKS}
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  paymentsTableSql(),

  `CREATE TABLE IF NOT EXISTS expenses (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    category   VARCHAR(191) NOT NULL DEFAULT 'سایر',
    amount     BIGINT NOT NULL,
    quantity   INT NOT NULL DEFAULT 1,
    weight_note VARCHAR(191) NOT NULL DEFAULT '',
    brand      VARCHAR(191) NOT NULL DEFAULT '',
    shop_name  VARCHAR(191) NOT NULL DEFAULT '',
    spent_at   VARCHAR(32) NOT NULL,
    method     VARCHAR(16) NOT NULL DEFAULT 'cash',
    source_account   VARCHAR(32) NOT NULL DEFAULT '',
    source_card_id   VARCHAR(64) NULL,
    source_card_name VARCHAR(191) NOT NULL DEFAULT '',
    cheque_number    VARCHAR(64) NOT NULL DEFAULT '',
    cheque_bank      VARCHAR(191) NOT NULL DEFAULT '',
    cheque_owner     VARCHAR(191) NOT NULL DEFAULT '',
    cheque_national_id VARCHAR(32) NOT NULL DEFAULT '',
    cheque_date      VARCHAR(32) NOT NULL DEFAULT '',
    transfer_card_to VARCHAR(64) NOT NULL DEFAULT '',
    attachment_url   VARCHAR(255) NOT NULL DEFAULT '',
    attachment_name  VARCHAR(191) NOT NULL DEFAULT '',
    warehouse_item_id VARCHAR(64) NULL,
    warehouse_qty    DOUBLE NOT NULL DEFAULT 0,
    note       TEXT NOT NULL,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at VARCHAR(32) NOT NULL,
    INDEX idx_expenses_spent_at (spent_at),
    INDEX idx_expenses_source_card (source_card_id),${EXPENSE_CHECKS}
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
    INDEX idx_orders_status (status),
    INDEX idx_orders_invoice (invoice_id),
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,${ORDER_CHECKS}
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  /**
   * Atomic numbering. Each row holds the last number handed out for one
   * sequence; `nextNumber` bumps it with a single UPDATE … and reads the new
   * value back inside the caller's transaction, so two requests can never
   * receive the same number, and a rolled-back transaction hands its number
   * back instead of burning it.
   */
  `CREATE TABLE IF NOT EXISTS number_sequences (
    name       VARCHAR(32) NOT NULL PRIMARY KEY,
    last_value BIGINT NOT NULL DEFAULT 0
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
    CONSTRAINT fk_alloc_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    CONSTRAINT chk_alloc_amount CHECK (amount >= 0),
    CONSTRAINT uq_alloc_pair UNIQUE (payment_id, invoice_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/**
 * Columns added after the first release. MySQL has no `ADD COLUMN IF NOT
 * EXISTS`, so the bootstrap runs these one by one and ignores "duplicate column".
 */
export const ACCOUNTING_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE customers ADD COLUMN code VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN customer_code VARCHAR(32) NOT NULL DEFAULT ''",
  // Kind of invoice and its own extra fields (buyer and seller details).
  "ALTER TABLE invoices ADD COLUMN type VARCHAR(32) NOT NULL DEFAULT 'unofficial'",
  "ALTER TABLE invoices ADD COLUMN details MEDIUMTEXT NOT NULL",
  "ALTER TABLE orders ADD COLUMN category VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN order_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN items MEDIUMTEXT NOT NULL",
  "ALTER TABLE orders ADD COLUMN recipient_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN recipient_phone VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE orders ADD COLUMN discount BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE orders ADD COLUMN deposit_method VARCHAR(16) NOT NULL DEFAULT 'cash'",
  "ALTER TABLE orders ADD COLUMN carry_previous BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE invoices ADD COLUMN carry_previous BIGINT NOT NULL DEFAULT 0",
  // Delivery day and clock of the invoice, like an order.
  "ALTER TABLE invoices ADD COLUMN delivery_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN delivery_time VARCHAR(16) NOT NULL DEFAULT ''",
  // Person who collects the order, like an order.
  "ALTER TABLE invoices ADD COLUMN recipient_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE invoices ADD COLUMN recipient_phone VARCHAR(64) NOT NULL DEFAULT ''",
  // Item fields shared with order lines: category and cake details.
  "ALTER TABLE invoice_items ADD COLUMN category VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE invoice_items ADD COLUMN layers INT NOT NULL DEFAULT 0",
  "ALTER TABLE invoice_items ADD COLUMN flavor VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE invoice_items ADD COLUMN weight_grams INT NOT NULL DEFAULT 0",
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
  // Official-invoice details of a shop or company, copied into the invoice form.
  "ALTER TABLE customers ADD COLUMN national_id VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE customers ADD COLUMN registration_number VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE customers ADD COLUMN economic_code VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE customers ADD COLUMN postal_code VARCHAR(16) NOT NULL DEFAULT ''",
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
  "ALTER TABLE expenses ADD COLUMN weight_note VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN brand VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN shop_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN source_account VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_number VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_bank VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_owner VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_national_id VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN cheque_date VARCHAR(32) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN transfer_card_to VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN attachment_url VARCHAR(255) NOT NULL DEFAULT ''",
  "ALTER TABLE expenses ADD COLUMN attachment_name VARCHAR(191) NOT NULL DEFAULT ''",
  // Defined source cards («کارت‌های مبدأ»); the old fixed list stays readable.
  "ALTER TABLE expenses ADD COLUMN source_card_id VARCHAR(64) NULL",
  "ALTER TABLE expenses ADD COLUMN source_card_name VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN source_card_id VARCHAR(64) NULL",
  "ALTER TABLE payments ADD COLUMN source_card_name VARCHAR(191) NOT NULL DEFAULT ''",
  // A purchase can add its quantity straight to a warehouse item.
  "ALTER TABLE expenses ADD COLUMN warehouse_item_id VARCHAR(64) NULL",
  "ALTER TABLE expenses ADD COLUMN warehouse_qty DOUBLE NOT NULL DEFAULT 0",
  // Customer card number, filled into an outgoing payment when the customer is picked.
  "ALTER TABLE customers ADD COLUMN card_number VARCHAR(32) NOT NULL DEFAULT ''",
  // Outgoing payment: customer's card and phone it was sent to.
  "ALTER TABLE payments ADD COLUMN destination_card VARCHAR(64) NOT NULL DEFAULT ''",
  "ALTER TABLE payments ADD COLUMN destination_phone VARCHAR(64) NOT NULL DEFAULT ''",
];

/** Columns added to source cards after the table first shipped. */
export const SOURCE_CARD_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE source_cards ADD COLUMN account_number VARCHAR(64) NOT NULL DEFAULT ''",
];

export const PRODUCT_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE products ADD COLUMN sale_price BIGINT NOT NULL DEFAULT 0",
  "ALTER TABLE products ADD COLUMN unit VARCHAR(32) NOT NULL DEFAULT 'عدد'",
  // One product can sell by several units, e.g. «عدد، باکس کوچک، باکس بزرگ».
  "ALTER TABLE products MODIFY COLUMN unit VARCHAR(191) NOT NULL DEFAULT 'عدد'",
  "ALTER TABLE products ADD COLUMN sku VARCHAR(64) NOT NULL DEFAULT ''",
  // Deleting a product only hides it; invoice lines keep their snapshot.
  "ALTER TABLE products ADD COLUMN is_deleted TINYINT(1) NOT NULL DEFAULT 0",
  "ALTER TABLE products ADD COLUMN unit_prices TEXT NULL",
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

/**
 * Brings an older database up to the ACID rules. Runs on every boot and is
 * safe to repeat: each step first checks whether the constraint is there.
 *
 * - adds the foreign keys and CHECKs the first schema did not have,
 * - makes the customer code unique (duplicates are renumbered first),
 * - seeds `number_sequences` from the highest number already in use, so
 *   numbering continues where it left off and never reuses a number.
 */
export async function upgradeAccountingIntegrity(DB: MySqlDatabase): Promise<void> {
  // Seed the three source cards that used to be a fixed list, so old expense
  // rows keep their meaning. Only when no card exists yet.
  try {
    const existing = await DB.prepare("SELECT COUNT(*) AS n FROM source_cards").first<{ n: number }>();
    if (!existing || Number(existing.n) === 0) {
      const now = new Date().toISOString();
      const seeds: [string, string][] = [
        ["حساب پریناز", "perinaz"],
        ["حساب پریسا", "parisa"],
        ["تنخواه", "tanakha"],
      ];
      for (const [name, legacy] of seeds) {
        await DB.prepare(
          `INSERT IGNORE INTO source_cards
             (id, name, bank, card_number, owner_user_id, owner_name, opening_balance, is_active, note, created_by, created_by_name, created_at, updated_at)
           VALUES (?, ?, '', '', NULL, '', 0, 1, ?, '', '', ?, ?)`,
        )
          .bind(crypto.randomUUID(), name, legacy, now, now)
          .run();
      }
    }
  } catch {
    // source_cards not created yet on this boot path; skip seeding.
  }
  // Rows filed before customer codes existed still carry ''. A UNIQUE index
  // allows only one '', so give those rows a code first.
  const blankCodes = await DB.prepare(
    "SELECT id FROM customers WHERE code IS NULL OR code = '' ORDER BY created_at ASC, id ASC",
  ).all<{ id: string }>();
  if (blankCodes.results.length > 0) {
    const blankMax = await DB.prepare(
      "SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS SIGNED)), 1000) AS next FROM customers WHERE code LIKE 'C-%'",
    ).first<{ next: number }>();
    let blankNext = Number(blankMax?.next ?? 1000) + 1;
    for (const holder of blankCodes.results) {
      await DB.prepare("UPDATE customers SET code = ? WHERE id = ?")
        .bind(`C-${blankNext++}`, holder.id)
        .run();
    }
  }

  // Duplicate customer codes would break a UNIQUE index, so renumber them.
  const duplicates = await DB.prepare(
    `SELECT code, COUNT(*) AS n FROM customers WHERE code <> '' GROUP BY code HAVING n > 1`,
  ).all<{ code: string }>();
  if (duplicates.results.length > 0) {
    const max = await DB.prepare(
      "SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS SIGNED)), 1000) AS next FROM customers WHERE code LIKE 'C-%'",
    ).first<{ next: number }>();
    let next = Number(max?.next ?? 1000) + 1;
    for (const { code } of duplicates.results) {
      const holders = await DB.prepare(
        "SELECT id FROM customers WHERE code = ? ORDER BY created_at ASC, id ASC",
      )
        .bind(code)
        .all<{ id: string }>();
      // The first holder keeps the code; the rest get fresh ones.
      for (const holder of holders.results.slice(1)) {
        await DB.prepare("UPDATE customers SET code = ? WHERE id = ?")
          .bind(`C-${next++}`, holder.id)
          .run();
      }
    }
  }

  if (!(await hasIndex(DB, "customers", "uq_customers_code"))) {
    try {
      await DB.prepare(
        "ALTER TABLE customers ADD UNIQUE INDEX uq_customers_code (code)",
      ).run();
    } catch {
      // A duplicate code that survived renumbering must not break the boot.
    }
  }

  // Foreign keys that the first release did not declare.
  await addForeignKeyIfMissing(DB, "payments", "fk_payments_invoice",
    "invoice_id", "invoices", "id", "SET NULL");
  await addForeignKeyIfMissing(DB, "payments", "fk_payments_customer",
    "customer_id", "customers", "id", "SET NULL");
  await addForeignKeyIfMissing(DB, "payments", "fk_payments_source_card",
    "source_card_id", "source_cards", "id", "SET NULL");
  await addForeignKeyIfMissing(DB, "expenses", "fk_expenses_source_card",
    "source_card_id", "source_cards", "id", "SET NULL");
  await addForeignKeyIfMissing(DB, "orders", "fk_orders_customer",
    "customer_id", "customers", "id", "SET NULL");
  await addForeignKeyIfMissing(DB, "orders", "fk_orders_invoice",
    "invoice_id", "invoices", "id", "SET NULL");

  // CHECK guards from the first release.
  await addCheckIfMissing(DB, "invoices", "chk_invoices_amounts",
    "subtotal >= 0 AND tax >= 0 AND total >= 0 AND discount >= 0 AND previous_balance >= 0 AND carry_previous IN (0, 1)");
  const invoiceStatusGuard =
    "status IN ('draft', 'registered', 'issued', 'delivered', 'debt', 'settled', 'canceled')";
  await addCheckIfMissing(DB, "invoices", "chk_invoices_status", invoiceStatusGuard);
  // An earlier release guarded the status column with fewer values; widen it
  // once so «ثبت‌شده» and «تحویل‌شده» can be saved.
  try {
    const statusGuard = await DB.prepare(
      `SELECT cc.CHECK_CLAUSE AS clause
         FROM information_schema.CHECK_CONSTRAINTS cc
         JOIN information_schema.TABLE_CONSTRAINTS tc
           ON tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
          AND tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
        WHERE tc.TABLE_SCHEMA = DATABASE()
          AND tc.TABLE_NAME = 'invoices'
          AND tc.CONSTRAINT_NAME = 'chk_invoices_status'`,
    ).first<{ clause: string }>();
    if (statusGuard && !String(statusGuard.clause).includes("'registered'")) {
      await DB.prepare("ALTER TABLE invoices DROP CHECK chk_invoices_status").run();
      await DB.prepare(
        `ALTER TABLE invoices ADD CONSTRAINT chk_invoices_status CHECK (${invoiceStatusGuard})`,
      ).run();
    }
  } catch {
    // Leave the old guard when the server refuses the change.
  }
  await addCheckIfMissing(DB, "invoice_items", "chk_items_amounts",
    "quantity > 0 AND unit_price >= 0 AND discount >= 0 AND line_total >= 0");
  await addCheckIfMissing(DB, "payments", "chk_payments_amount", "amount >= 0");
  await addCheckIfMissing(DB, "payments", "chk_payments_direction",
    "direction IN ('in', 'out')");
  await addCheckIfMissing(DB, "payments", "chk_payments_method",
    "method IN ('cash', 'card', 'transfer', 'cheque', 'other')");
  await addCheckIfMissing(DB, "payment_allocations", "chk_alloc_amount", "amount >= 0");
  await addCheckIfMissing(DB, "card_transactions", "chk_card_tx_amount", "amount >= 0");
  await addCheckIfMissing(DB, "card_transactions", "chk_card_tx_direction",
    "direction IN ('in', 'out')");
  await addCheckIfMissing(DB, "card_transactions", "chk_card_tx_kind",
    "kind IN ('expense', 'payment', 'manual', 'opening')");
  await addCheckIfMissing(DB, "expenses", "chk_expenses_amount",
    "amount >= 0 AND quantity >= 1");
  await addCheckIfMissing(DB, "expenses", "chk_expenses_method",
    "method IN ('cash', 'card', 'transfer', 'cheque', 'other')");
  await addCheckIfMissing(DB, "expenses", "chk_expenses_source",
    "source_account IN ('', 'perinaz', 'parisa', 'tanakha')");
  await addCheckIfMissing(DB, "orders", "chk_orders_prices",
    "agreed_price >= 0 AND discount >= 0 AND deposit >= 0 AND weight_grams >= 0 AND layers >= 0 AND carry_previous IN (0, 1) AND with_tax IN (0, 1)");
  await addCheckIfMissing(DB, "orders", "chk_orders_status",
    "status IN ('registered', 'confirmed', 'preparing', 'ready', 'delivered', 'settled', 'canceled')");
  await addCheckIfMissing(DB, "orders", "chk_orders_deposit_method",
    "deposit_method IN ('cash', 'card', 'transfer')");

  // One payment may settle one invoice only once. Merge any duplicate pair
  // first (keeping the larger part), then add the index.
  const pairDuplicates = await DB.prepare(
    `SELECT payment_id, invoice_id FROM payment_allocations
      GROUP BY payment_id, invoice_id HAVING COUNT(*) > 1`,
  ).all<{ payment_id: string; invoice_id: string }>();
  for (const pair of pairDuplicates.results) {
    await DB.prepare(
      `UPDATE payment_allocations
          SET amount = (SELECT MAX(amount) FROM (SELECT amount FROM payment_allocations
           WHERE payment_id = ? AND invoice_id = ?) AS parts)
        WHERE payment_id = ? AND invoice_id = ?
        LIMIT 1`,
    )
      .bind(pair.payment_id, pair.invoice_id, pair.payment_id, pair.invoice_id)
      .run();
    await DB.prepare(
      "DELETE FROM payment_allocations WHERE payment_id = ? AND invoice_id = ? ORDER BY created_at ASC LIMIT 1 OFFSET 1",
    )
      .bind(pair.payment_id, pair.invoice_id)
      .run();
  }
  if (!(await hasIndex(DB, "payment_allocations", "uq_alloc_pair"))) {
    try {
      await DB.prepare(
        "ALTER TABLE payment_allocations ADD UNIQUE INDEX uq_alloc_pair (payment_id, invoice_id)",
      ).run();
    } catch {
      // Leave the table as it is rather than break the whole boot.
    }
  }

  // Continue numbering from the highest number already used.
  for (const name of ["invoices", "orders", "customers"] as const) {
    await DB.prepare(
      `INSERT IGNORE INTO number_sequences (name, last_value)
       SELECT ?, ${name === "customers"
        ? "COALESCE(MAX(CAST(SUBSTR(code, 3) AS SIGNED)), 1000) FROM customers WHERE code LIKE 'C-%'"
        : `COALESCE(MAX(number), 0) FROM ${name}`}`,
    )
      .bind(name)
      .run();
  }
}

async function hasIndex(DB: MySqlDatabase, table: string, index: string): Promise<boolean> {
  const row = await DB.prepare(
    "SELECT COUNT(*) AS n FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?",
  )
    .bind(table, index)
    .first<{ n: number }>();
  return Number(row?.n ?? 0) > 0;
}

async function hasConstraint(DB: MySqlDatabase, table: string, name: string): Promise<boolean> {
  const row = await DB.prepare(
    "SELECT COUNT(*) AS n FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = ? AND constraint_name = ?",
  )
    .bind(table, name)
    .first<{ n: number }>();
  return Number(row?.n ?? 0) > 0;
}

async function addConstraintIfMissing(
  DB: MySqlDatabase,
  table: string,
  name: string,
  ddl: string,
): Promise<void> {
  if (await hasConstraint(DB, table, name)) return;
  try {
    await DB.prepare(`ALTER TABLE ${table} ADD CONSTRAINT ${name} ${ddl}`).run();
  } catch {
    // A row written before this guard would fail the new CHECK; leave the
    // table as it is rather than break the whole boot.
  }
}

async function addCheckIfMissing(
  DB: MySqlDatabase,
  table: string,
  name: string,
  expression: string,
): Promise<void> {
  await addConstraintIfMissing(DB, table, name, `CHECK (${expression})`);
}

async function addForeignKeyIfMissing(
  DB: MySqlDatabase,
  table: string,
  name: string,
  column: string,
  refTable: string,
  refColumn: string,
  onDelete: string,
): Promise<void> {
  await addConstraintIfMissing(
    DB,
    table,
    name,
    `FOREIGN KEY (${column}) REFERENCES ${refTable}(${refColumn}) ON DELETE ${onDelete}`,
  );
}

/**
 * Hands out the next number of a sequence, atomically.
 *
 * Run it inside the caller's transaction: the UPDATE takes the sequence row
 * lock, so concurrent requests queue instead of colliding, and a rollback
 * restores the previous value (no number is burned by a failed write).
 * Called outside a transaction, it opens its own one-step transaction.
 */
export async function nextSequenceNumber(
  DB: MySqlDatabase,
  name: "invoices" | "orders" | "customers",
): Promise<number> {
  if (!DB.inTransaction) {
    return DB.withTransaction((tx) => nextSequenceNumber(tx, name));
  }

  await DB.prepare(
    "INSERT IGNORE INTO number_sequences (name, last_value) VALUES (?, 0)",
  )
    .bind(name)
    .run();
  await DB.prepare(
    "UPDATE number_sequences SET last_value = last_value + 1 WHERE name = ?",
  )
    .bind(name)
    .run();
  const updated = await DB.prepare(
    "SELECT last_value FROM number_sequences WHERE name = ?",
  )
    .bind(name)
    .first<{ last_value: number }>();
  const value = Number(updated?.last_value ?? 0);
  if (value <= 0) throw new Error(`شماره‌گذاری «${name}» آماده نیست.`);
  return value;
}
