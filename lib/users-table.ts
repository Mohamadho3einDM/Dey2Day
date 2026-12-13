/** Panel users and their permissions (MySQL 8, utf8mb4). */
export const USER_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS admin_users (
    id            VARCHAR(64) NOT NULL PRIMARY KEY,
    username      VARCHAR(64) NOT NULL UNIQUE,
    name          VARCHAR(191) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(16) NOT NULL DEFAULT 'staff',
    permissions   TEXT NOT NULL,
    is_active     TINYINT(1) NOT NULL DEFAULT 1,
    created_at    VARCHAR(32) NOT NULL,
    updated_at    VARCHAR(32) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  // Short-lived login codes (second step). Only the hash of the code is kept.
  `CREATE TABLE IF NOT EXISTS login_otps (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    user_id    VARCHAR(64) NULL,
    code_hash  VARCHAR(64) NOT NULL,
    attempts   INT NOT NULL DEFAULT 0,
    expires_at VARCHAR(32) NOT NULL,
    created_at VARCHAR(32) NOT NULL,
    KEY idx_login_otps_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/** Column upgrades for an older `admin_users` table (idempotent). */
export const USER_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE admin_users ADD COLUMN email VARCHAR(191) NOT NULL DEFAULT ''",
];
