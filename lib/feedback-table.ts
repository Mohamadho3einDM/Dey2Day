/** Public feedback box («انتقادات و پیشنهادات») table (MySQL 8, utf8mb4). */
export const FEEDBACK_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS feedback_messages (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    first_name VARCHAR(191) NOT NULL DEFAULT '',
    last_name  VARCHAR(191) NOT NULL DEFAULT '',
    phone      VARCHAR(64) NOT NULL DEFAULT '',
    message    TEXT NOT NULL,
    locale     VARCHAR(8) NOT NULL DEFAULT 'fa',
    ip_hash    VARCHAR(64) NOT NULL DEFAULT '',
    is_read    TINYINT(1) NOT NULL DEFAULT 0,
    created_at VARCHAR(32) NOT NULL,
    INDEX idx_feedback_created (created_at DESC),
    INDEX idx_feedback_ip (ip_hash, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
