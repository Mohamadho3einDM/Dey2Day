import { createHmac, randomBytes, randomInt, pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db";
import { getEnv } from "./cloudflare";
import { sendLoginCode } from "./mail";

/**
 * One-time email codes for the second login step.
 *
 * Security rules for these codes:
 * - The code comes from a cryptographic generator (`randomInt`), never
 *   from Math.random, so it cannot be predicted from earlier output.
 * - The plain code is never stored. Only `v2$<iterations>$<salt>$<hash>`
 *   is kept, where the hash is PBKDF2 over an HMAC keyed with the server
 *   secret. A database leak alone therefore reveals nothing usable:
 * - A code lives for a few minutes, dies after a few wrong tries, and
 *   can be sent again only after a cooldown. Wrong tries are counted
 *   with one atomic UPDATE, and a correct code is deleted in the same
 *   statement that claims it, so two parallel requests cannot both win.
 * - Hash comparison is constant-time.
 * - The pending session is a signed ticket bound to the user, so a code
 *   can only finish the login it was created for.
 */

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const PBKDF2_ITERATIONS = 100_000;

/** The pending-login cookie holds the ticket, not the full session. */
export const PENDING_COOKIE = "dey2day_pending";

const pbkdf2Async = promisify(pbkdf2);

/** Server-only pepper for the code HMAC. Fails closed in production. */
async function codePepper(): Promise<string> {
  const env = await getEnv();
  const value = env.AUTH_SECRET || "";
  if (value.length >= 32 && value !== "dey2day-development-secret-change-me") return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is not set to a strong value.");
  }
  return value || "dey2day-development-pepper";
}

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

function fromBase64(value: string): Uint8Array {
  return new Uint8Array(Buffer.from(value, "base64"));
}

/** Hashes a code for storage: `v2$<iterations>$<salt b64>$<hash b64>`. */
async function hashLoginCode(code: string, pepper: string): Promise<string> {
  const salt = randomBytes(16);
  const inner = createHmac("sha256", pepper)
    .update(`${salt.toString("hex")}:${code}`)
    .digest("hex");
  const hash = await pbkdf2Async(inner, salt, PBKDF2_ITERATIONS, 32, "sha256");
  return `v2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(hash))}`;
}

/** Checks a typed code against a stored `v2$...` hash in constant time. */
async function matchesLoginCode(code: string, stored: string, pepper: string): Promise<boolean> {
  const [scheme, iterations, saltB64, expectedB64] = stored.split("$");
  if (scheme !== "v2" || !iterations || !saltB64 || !expectedB64) return false;
  const rounds = Number(iterations);
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 2_000_000) return false;
  const salt = fromBase64(saltB64);
  const inner = createHmac("sha256", pepper)
    .update(`${Buffer.from(salt).toString("hex")}:${code}`)
    .digest("hex");
  const hash = Buffer.from(await pbkdf2Async(inner, Buffer.from(salt), rounds, 32, "sha256"));
  const expected = Buffer.from(fromBase64(expectedB64));
  if (hash.length !== expected.length) return false;
  return timingSafeEqual(hash, expected);
}

interface OtpRow {
  id: string;
  user_id: string | null;
  code_hash: string;
  attempts: number;
  expires_at: string;
  created_at: string;
}

/** Creates a fresh code for the user and mails it. Deletes older codes. */
export async function issueLoginCode(input: {
  userId: string | null;
  email: string;
}): Promise<{ ok: true; otpId: string } | { ok: false; error: string; status: number }> {
  if (!input.email.trim()) {
    return {
      ok: false,
      error: "برای این کاربر ایمیل ثبت نشده است. از «رمز زاپاس» استفاده کنید.",
      status: 400,
    };
  }

  const db = await getDb();
  const now = Date.now();
  const subject = input.userId ?? "";

  const last = await db
    .prepare("SELECT id, created_at, expires_at FROM login_otps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1")
    .bind(subject)
    .first<{ id: string; created_at: string; expires_at: string }>();
  if (last?.created_at) {
    const lastTime = new Date(last.created_at).getTime();
    if (now - lastTime < RESEND_COOLDOWN_MS && new Date(last.expires_at).getTime() > now) {
      // A live code was just sent; reuse it instead of mailing again.
      return { ok: true, otpId: last.id };
    }
    if (now - lastTime < RESEND_COOLDOWN_MS) {
      return {
        ok: false,
        error: "کد قبلی تازه ارسال شده است. یک دقیقه دیگر دوباره تلاش کنید.",
        status: 429,
      };
    }
  }

  // Cryptographic generator: uniform in [0, 1_000_000), no modulo bias.
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const otpId = crypto.randomUUID();
  const nowIso = new Date(now).toISOString();
  const expiresIso = new Date(now + OTP_TTL_MS).toISOString();
  const codeHash = await hashLoginCode(code, await codePepper());

  await db.batch([
    db.prepare("DELETE FROM login_otps WHERE user_id = ?").bind(subject),
    db
      .prepare(
        `INSERT INTO login_otps (id, user_id, code_hash, attempts, expires_at, created_at)
         VALUES (?, ?, ?, 0, ?, ?)`,
      )
      .bind(otpId, input.userId, codeHash, expiresIso, nowIso),
  ]);

  const sent = await sendLoginCode(input.email, code);
  if (!sent) {
    await db
      .prepare("DELETE FROM login_otps WHERE id = ?")
      .bind(otpId)
      .run()
      .catch(() => undefined);
    return {
      ok: false,
      error: "ارسال ایمیل کد تأیید ناموفق بود. از «رمز زاپاس» استفاده کنید.",
      status: 502,
    };
  }

  return { ok: true, otpId };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

/** Checks a typed code against the stored hash. */
export async function verifyLoginCode(input: {
  otpId: string;
  userId: string | null;
  code: string;
}): Promise<VerifyResult> {
  const code = input.code.replace(/\D/g, "");
  if (code.length !== 6) {
    return { ok: false, error: "کد تأیید باید ۶ رقم باشد.", status: 400 };
  }

  const pepper = await codePepper();
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM login_otps WHERE id = ?")
    .bind(input.otpId)
    .first<OtpRow>();
  if (!row || row.user_id !== input.userId) {
    return { ok: false, error: "کد تأیید معتبر نیست. دوباره وارد شوید.", status: 400 };
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare("DELETE FROM login_otps WHERE id = ?").bind(row.id).run().catch(() => undefined);
    return { ok: false, error: "کد تأیید منقضی شده است. کد تازه بگیرید.", status: 400 };
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "تعداد تلاش‌ها تمام شد. کد تازه بگیرید.", status: 429 };
  }

  // Count this try first, in one atomic statement capped at the limit:
  // parallel guesses cannot slip past it, and the counter never overflows.
  const bumped = await db
    .prepare(
      `UPDATE login_otps SET attempts = attempts + 1
       WHERE id = ? AND attempts < ?`,
    )
    .bind(row.id, OTP_MAX_ATTEMPTS)
    .run();
  if (bumped.meta.changes === 0) {
    return { ok: false, error: "تعداد تلاش‌ها تمام شد. کد تازه بگیرید.", status: 429 };
  }

  const matches = await matchesLoginCode(code, row.code_hash, pepper);
  if (!matches) {
    return { ok: false, error: "کد تأیید درست نیست.", status: 401 };
  }

  // Claim the code: only the request whose DELETE removes the row wins;
  // a parallel replay finds nothing and is rejected.
  const claimed = await db
    .prepare("DELETE FROM login_otps WHERE id = ? AND code_hash = ?")
    .bind(row.id, row.code_hash)
    .run();
  if (claimed.meta.changes === 0) {
    return { ok: false, error: "کد تأیید قبلاً استفاده شده است.", status: 400 };
  }
  return { ok: true };
}
