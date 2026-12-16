/**
 * Attendance records (MySQL 8, utf8mb4).
 *
 * - `kind = 'self'` is a panel user's own daily check-in/check-out. One row
 *   per user per day: `self_key` is `"<userId>|<workDate>"` and is unique.
 * - `kind = 'guest'` is an outside worker (for example an hourly driver) that
 *   a manager adds by name, date and hours worked. `self_key` stays NULL, so
 *   several guests can be recorded on the same day.
 * - `work_date` is the Tehran business day (ISO YYYY-MM-DD). `check_in_at`
 *   and `check_out_at` keep the exact moment (ISO timestamp) from the server.
 */
export const ATTENDANCE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS attendance_records (
    id              VARCHAR(64) NOT NULL PRIMARY KEY,
    kind            VARCHAR(8) NOT NULL DEFAULT 'self',
    self_key        VARCHAR(160) NULL,
    user_id         VARCHAR(64) NOT NULL DEFAULT '',
    person_name     VARCHAR(191) NOT NULL,
    work_date       VARCHAR(16) NOT NULL,
    check_in_at     VARCHAR(40) NOT NULL DEFAULT '',
    check_out_at    VARCHAR(40) NOT NULL DEFAULT '',
    hours           DOUBLE NOT NULL DEFAULT 0,
    note            TEXT NOT NULL,
    created_by      VARCHAR(64) NOT NULL DEFAULT '',
    created_by_name VARCHAR(191) NOT NULL DEFAULT '',
    created_at      VARCHAR(32) NOT NULL,
    updated_at      VARCHAR(32) NOT NULL,
    UNIQUE KEY uq_attendance_self (self_key),
    INDEX idx_attendance_date (work_date),
    INDEX idx_attendance_user (user_id, work_date),
    CONSTRAINT chk_attendance_kind CHECK (kind IN ('self', 'guest')),
    CONSTRAINT chk_attendance_hours CHECK (hours >= 0)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
