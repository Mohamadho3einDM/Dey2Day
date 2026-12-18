/** «چک‌نویس» quick notes table (MySQL, utf8mb4). Reminder only, never accounting. */
export const SCRATCH_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS scratch_notes (
    id          VARCHAR(64) NOT NULL PRIMARY KEY,
    text        TEXT NOT NULL,
    images_json TEXT NOT NULL,
    audio_name  VARCHAR(191) NOT NULL DEFAULT '',
    audio_url   VARCHAR(64) NOT NULL DEFAULT '',
    created_by  VARCHAR(191) NOT NULL DEFAULT '',
    owner_key   VARCHAR(191) NOT NULL DEFAULT '',
    created_at  VARCHAR(32) NOT NULL,
    INDEX idx_scratch_created (created_at DESC),
    INDEX idx_scratch_owner (owner_key, created_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/** Adds the owner column to a scratch table that predates per-user notes. */
export const SCRATCH_COLUMN_UPGRADES: string[] = [
  "ALTER TABLE scratch_notes ADD COLUMN owner_key VARCHAR(191) NOT NULL DEFAULT ''",
  "ALTER TABLE scratch_notes ADD INDEX idx_scratch_owner (owner_key, created_at DESC)",
];
