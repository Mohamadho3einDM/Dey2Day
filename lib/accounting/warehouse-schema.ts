/**
 * Warehouse tables (MySQL 8, utf8mb4).
 *
 * - `warehouse_items` holds every item the atelier keeps: packaging such as
 *   jars and boxes, or raw material such as flour and sugar.
 * - `warehouse_movements` is the ledger. Stock is never stored as a number;
 *   it is the sum of incoming rows minus outgoing rows, so the history and
 *   the stock can never disagree. Each row keeps who did it and the exact
 *   time (`created_at`), plus the business day (`occurred_at`).
 * - `warehouse_product_links` says how much of an item a sold product uses:
 *   selling one jar cake takes one jar. A product can need several items.
 *
 * The non-refrigerated store («غیر یخچالی») uses the three tables above.
 * The refrigerated store («یخچالی») has its own three tables below, with the
 * same columns, so the two stores never share a row.
 */
export const WAREHOUSE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS warehouse_items (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    name            VARCHAR(191) NOT NULL,
    unit            VARCHAR(32) NOT NULL DEFAULT 'عدد',
    note            TEXT NOT NULL,
    is_active       TINYINT(1) NOT NULL DEFAULT 1,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    updated_at      VARCHAR(32) NOT NULL,
    INDEX idx_warehouse_items_name (name),
    CONSTRAINT chk_warehouse_items_active CHECK (is_active IN (0, 1))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS warehouse_movements (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    item_id         VARCHAR(64) NOT NULL,
    item_name       VARCHAR(191) NOT NULL DEFAULT '',
    direction       VARCHAR(8) NOT NULL,
    quantity        DOUBLE NOT NULL,
    unit            VARCHAR(32) NOT NULL DEFAULT 'عدد',
    kind            VARCHAR(24) NOT NULL DEFAULT 'manual_in',
    occurred_at     VARCHAR(32) NOT NULL,
    note            TEXT NOT NULL,
    ref_type        VARCHAR(16) NOT NULL DEFAULT '',
    ref_id          VARCHAR(64) NOT NULL DEFAULT '',
    ref_label       VARCHAR(255) NOT NULL DEFAULT '',
    reverses_id     VARCHAR(64) NOT NULL DEFAULT '',
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    INDEX idx_warehouse_mov_item (item_id, occurred_at),
    INDEX idx_warehouse_mov_ref (ref_type, ref_id),
    INDEX idx_warehouse_mov_reverses (reverses_id),
    INDEX idx_warehouse_mov_date (occurred_at),
    CONSTRAINT fk_warehouse_mov_item FOREIGN KEY (item_id) REFERENCES warehouse_items(id) ON DELETE CASCADE,
    CONSTRAINT chk_warehouse_mov_qty CHECK (quantity > 0),
    CONSTRAINT chk_warehouse_mov_direction CHECK (direction IN ('in', 'out')),
    CONSTRAINT chk_warehouse_mov_kind CHECK (kind IN ('purchase', 'sale', 'manual_in', 'manual_out', 'sale_return', 'purchase_return'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS warehouse_product_links (
    id           VARCHAR(64) NOT NULL PRIMARY KEY,
    item_id      VARCHAR(64) NOT NULL,
    product_id   VARCHAR(64) NOT NULL,
    qty_per_unit DOUBLE NOT NULL,
    created_at   VARCHAR(32) NOT NULL,
    UNIQUE KEY uq_warehouse_link (item_id, product_id),
    INDEX idx_warehouse_link_product (product_id),
    CONSTRAINT fk_warehouse_link_item FOREIGN KEY (item_id) REFERENCES warehouse_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_warehouse_link_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT chk_warehouse_link_qty CHECK (qty_per_unit > 0)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS cold_warehouse_items (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    name            VARCHAR(191) NOT NULL,
    unit            VARCHAR(32) NOT NULL DEFAULT 'عدد',
    note            TEXT NOT NULL,
    is_active       TINYINT(1) NOT NULL DEFAULT 1,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    updated_at      VARCHAR(32) NOT NULL,
    INDEX idx_cold_warehouse_items_name (name),
    CONSTRAINT chk_cold_warehouse_items_active CHECK (is_active IN (0, 1))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS cold_warehouse_movements (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    item_id         VARCHAR(64) NOT NULL,
    item_name       VARCHAR(191) NOT NULL DEFAULT '',
    direction       VARCHAR(8) NOT NULL,
    quantity        DOUBLE NOT NULL,
    unit            VARCHAR(32) NOT NULL DEFAULT 'عدد',
    kind            VARCHAR(24) NOT NULL DEFAULT 'manual_in',
    occurred_at     VARCHAR(32) NOT NULL,
    note            TEXT NOT NULL,
    ref_type        VARCHAR(16) NOT NULL DEFAULT '',
    ref_id          VARCHAR(64) NOT NULL DEFAULT '',
    ref_label       VARCHAR(255) NOT NULL DEFAULT '',
    reverses_id     VARCHAR(64) NOT NULL DEFAULT '',
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    INDEX idx_cold_warehouse_mov_item (item_id, occurred_at),
    INDEX idx_cold_warehouse_mov_ref (ref_type, ref_id),
    INDEX idx_cold_warehouse_mov_reverses (reverses_id),
    INDEX idx_cold_warehouse_mov_date (occurred_at),
    CONSTRAINT fk_cold_warehouse_mov_item FOREIGN KEY (item_id) REFERENCES cold_warehouse_items(id) ON DELETE CASCADE,
    CONSTRAINT chk_cold_warehouse_mov_qty CHECK (quantity > 0),
    CONSTRAINT chk_cold_warehouse_mov_direction CHECK (direction IN ('in', 'out')),
    CONSTRAINT chk_cold_warehouse_mov_kind CHECK (kind IN ('purchase', 'sale', 'manual_in', 'manual_out', 'sale_return', 'purchase_return'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS cold_warehouse_product_links (
    id           VARCHAR(64) NOT NULL PRIMARY KEY,
    item_id      VARCHAR(64) NOT NULL,
    product_id   VARCHAR(64) NOT NULL,
    qty_per_unit DOUBLE NOT NULL,
    created_at   VARCHAR(32) NOT NULL,
    UNIQUE KEY uq_cold_warehouse_link (item_id, product_id),
    INDEX idx_cold_warehouse_link_product (product_id),
    CONSTRAINT fk_cold_warehouse_link_item FOREIGN KEY (item_id) REFERENCES cold_warehouse_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_cold_warehouse_link_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT chk_cold_warehouse_link_qty CHECK (qty_per_unit > 0)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
