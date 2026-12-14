import { getDb } from "./db";

/**
 * Admin password storage.
 *
 * The password is never kept in clear text. `settings` holds one row with a
 * salted PBKDF2-SHA256 hash, so the owner can change the password from the
 * admin panel without touching secrets or redeploying.
 */

const SETTINGS_KEY = "admin_password_hash";
// Current guidance for PBKDF2-SHA256 is 600k rounds. Older hashes keep
// their own round count in the stored string, so they still verify and are
// upgraded the next time the password is changed.
const ITERATIONS = 600_000;
const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function derive(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256,
  );
  return new Uint8Array(bits);
}

function equal(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

/** `pbkdf2$<iterations>$<salt>$<hash>`, all base64. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function matchesPasswordHash(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, expected] = stored.split("$");
  if (scheme !== "pbkdf2" || !iterations || !salt || !expected) return false;

  const hash = await derive(password, fromBase64(salt), Number(iterations) || ITERATIONS);
  return equal(toBase64(hash), expected);
}

/** The saved hash, or null when the panel still uses ADMIN_PASSWORD. */
export async function getPasswordHash(): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(SETTINGS_KEY)
    .first<{ value: string }>();
  return row?.value ? row.value : null;
}

export async function savePassword(password: string): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(SETTINGS_KEY, await hashPassword(password), new Date().toISOString())
    .run();
}
