import { getDb } from "./db";
import {
  DEFAULT_SETTINGS,
  SETTINGS_FIELDS,
  type SiteSettings,
} from "./site-settings";

/**
 * Reads every editable site setting, falling back to the built-in copy for
 * keys the owner has not saved yet.
 */
export async function getSettings(): Promise<SiteSettings> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT `key`, value FROM settings")
    .all<{ key: string; value: string }>();

  const stored = new Map(results.map((row) => [row.key, row.value]));
  const settings: SiteSettings = { ...DEFAULT_SETTINGS };

  for (const field of SETTINGS_FIELDS) {
    const value = stored.get(field.key);
    if (typeof value === "string") settings[field.key] = value;
  }

  return settings;
}

/** Upserts the whole settings set in one batch. */
export async function saveSettings(value: SiteSettings): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();

  await db.batch(
    SETTINGS_FIELDS.map((field) =>
      db
        .prepare(
          `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind(field.key, value[field.key], now),
    ),
  );
}
