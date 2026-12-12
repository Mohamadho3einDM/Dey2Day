/**
 * Dey2day database schema (MySQL 8, utf8mb4).
 *
 * The archive has two central tables:
 *   products — editorial data, baking date, baking history, archive flag
 *   media    — ordered image / video records owned by a product
 *
 * Texts that the owner writes use TEXT. Columns that carry a key or a filter
 * use VARCHAR so MySQL can index them. Timestamps stay VARCHAR because the app
 * stores ISO strings with a `Z` and reads them back unchanged.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS products (
    id             VARCHAR(64) NOT NULL PRIMARY KEY,
    slug           VARCHAR(191) NOT NULL UNIQUE,
    title          VARCHAR(255) NOT NULL,
    description    TEXT NOT NULL,
    category       VARCHAR(191) NOT NULL,
    baking_date    VARCHAR(32) NULL,
    baking_history TEXT NOT NULL,
    ingredients    TEXT NOT NULL,
    is_archived    TINYINT(1) NOT NULL DEFAULT 0,
    is_deleted     TINYINT(1) NOT NULL DEFAULT 0,
    is_featured    TINYINT(1) NOT NULL DEFAULT 0,
    sale_price     BIGINT NOT NULL DEFAULT 0,
    unit           VARCHAR(191) NOT NULL DEFAULT 'عدد',
    sku            VARCHAR(64) NOT NULL DEFAULT '',
    created_at     VARCHAR(32) NOT NULL,
    updated_at     VARCHAR(32) NOT NULL,
    INDEX idx_products_archived (is_archived),
    INDEX idx_products_deleted (is_deleted),
    INDEX idx_products_category (category),
    INDEX idx_products_baking_date (baking_date)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS settings (
    \`key\`      VARCHAR(191) NOT NULL PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at VARCHAR(32) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS categories (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    name       VARCHAR(191) NOT NULL UNIQUE,
    is_active  TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at VARCHAR(32) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS media (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    product_id VARCHAR(64) NOT NULL,
    type       VARCHAR(16) NOT NULL,
    url        TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at VARCHAR(32) NOT NULL,
    INDEX idx_media_product (product_id, sort_order),
    CONSTRAINT fk_media_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
