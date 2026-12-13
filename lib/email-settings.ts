import { getDb } from "./db";
import { getEnv } from "./cloudflare";

/**
 * Where login codes are mailed from.
 *
 * Environment values win when set (the usual production setup). When they
 * are absent, the owner can fill this in from the panel instead — nothing
 * is hardcoded in code and the mailbox password is only kept in `settings`.
 */

export interface EmailSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  ownerEmail: string;
}

const KEYS = {
  host: "mail_smtp_host",
  port: "mail_smtp_port",
  user: "mail_user",
  password: "mail_password",
  from: "mail_from",
  ownerEmail: "owner_email",
} as const;

const DEFAULTS: EmailSettings = {
  host: "localhost",
  port: 465,
  user: "",
  password: "",
  from: "Dey2day <admin@deytoday.ir>",
  ownerEmail: "",
};

export async function getEmailSettings(): Promise<EmailSettings> {
  const env = await getEnv();
  const settings: EmailSettings = { ...DEFAULTS };

  try {
    const db = await getDb();
    const { results } = await db
      .prepare("SELECT `key`, value FROM settings WHERE `key` IN (?, ?, ?, ?, ?, ?)")
      .bind(...Object.values(KEYS))
      .all<{ key: string; value: string }>();
    const stored = new Map(results.map((r) => [r.key, r.value]));
    for (const [field, key] of Object.entries(KEYS) as [keyof EmailSettings, string][]) {
      const v = stored.get(key);
      if (typeof v === "string" && v !== "") {
        (settings as unknown as Record<string, unknown>)[field] = field === "port" ? Number(v) || 465 : v;
      }
    }
  } catch {
    // Fall through to environment/defaults.
  }

  // Environment wins over stored values when present.
  if (env.SMTP_HOST) settings.host = env.SMTP_HOST.trim();
  if (env.SMTP_PORT) {
    const p = Number(env.SMTP_PORT);
    if (Number.isFinite(p) && p > 0) settings.port = p;
  }
  if (env.MAIL_USER) settings.user = env.MAIL_USER.trim();
  if (env.MAIL_PASSWORD) settings.password = env.MAIL_PASSWORD;
  if (env.MAIL_FROM) settings.from = env.MAIL_FROM.trim();
  if (env.OWNER_EMAIL) settings.ownerEmail = env.OWNER_EMAIL.trim();

  return settings;
}

export async function saveEmailSettings(input: Partial<EmailSettings>): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const rows: [string, string][] = [];

  const put = (key: string, value: unknown) => {
    if (value !== undefined) rows.push([key, String(value ?? "")]);
  };
  put(KEYS.host, input.host);
  if (input.port !== undefined) {
    const p = Number(input.port);
    rows.push([KEYS.port, String(Number.isFinite(p) && p > 0 ? p : 465)]);
  }
  put(KEYS.user, input.user);
  // An empty password means "keep the one already saved".
  if (input.password) rows.push([KEYS.password, input.password]);
  put(KEYS.from, input.from);
  put(KEYS.ownerEmail, input.ownerEmail);

  if (rows.length === 0) return;
  await db.batch(
    rows.map(([key, value]) =>
      db
        .prepare(
          `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind(key, value, now),
    ),
  );
}
