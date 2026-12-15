/** «کوکیتو» cookie-builder entries for the lottery draw (MySQL, utf8mb4). */
export const COOKITO_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS cookito_entries (
    id             VARCHAR(64) NOT NULL PRIMARY KEY,
    name           VARCHAR(191) NOT NULL DEFAULT '',
    phone          VARCHAR(64) NOT NULL DEFAULT '',
    toppings_json  TEXT NOT NULL,
    toppings_text  TEXT NOT NULL,
    locale         VARCHAR(8) NOT NULL DEFAULT 'fa',
    ip_hash        VARCHAR(64) NOT NULL DEFAULT '',
    is_read        TINYINT(1) NOT NULL DEFAULT 0,
    created_at     VARCHAR(32) NOT NULL,
    INDEX idx_cookito_created (created_at DESC),
    INDEX idx_cookito_ip (ip_hash, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
