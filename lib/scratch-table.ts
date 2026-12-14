/** «چک‌نویس» quick notes table (MySQL, utf8mb4). Reminder only, never accounting. */
export const SCRATCH_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS scratch_notes (
    id          VARCHAR(64) NOT NULL PRIMARY KEY,
    text        TEXT NOT NULL,
    images_json TEXT NOT NULL,
    audio_name  VARCHAR(191) NOT NULL DEFAULT '',
    audio_url   VARCHAR(64) NOT NULL DEFAULT '',
    created_by  VARCHAR(191) NOT NULL DEFAULT '',
    created_at  VARCHAR(32) NOT NULL,
    INDEX idx_scratch_created (created_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
