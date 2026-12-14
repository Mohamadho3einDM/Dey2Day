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
  // Short-lived login codes (second step). Only a salted, slow hash of the
  // code is kept (see lib/login-otp.ts); the plain code is never stored.
  // The hash is longer than a plain SHA-256 hex digest, hence VARCHAR(255).
  `CREATE TABLE IF NOT EXISTS login_otps (
    id         VARCHAR(64) NOT NULL PRIMARY KEY,
    user_id    VARCHAR(64) NULL,
    code_hash  VARCHAR(255) NOT NULL,
    attempts   INT NOT NULL DEFAULT 0,
    expires_at VARCHAR(32) NOT NULL,
    created_at VARCHAR(32) NOT NULL,
    KEY idx_login_otps_user (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/** Column upgrades for an older `admin_users`/`login_otps` table (idempotent). */
export const USER_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE admin_users ADD COLUMN email VARCHAR(191) NOT NULL DEFAULT ''",
  // Older installs stored a 64-char SHA-256 of the code. Widen the column so
  // the salted PBKDF2 hashes fit; rows written before this upgrade simply
  // expire unused (codes live five minutes and are deleted on use).
  "ALTER TABLE login_otps MODIFY COLUMN code_hash VARCHAR(255) NOT NULL",
];
