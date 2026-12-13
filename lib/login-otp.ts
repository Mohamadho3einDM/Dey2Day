import { getDb } from "./db";
import { sendLoginCode } from "./mail";

/**
 * One-time email codes for the second login step.
 *
 * Only a hash of the code is stored. A code lives for a few minutes,
 * dies after a few wrong tries, and cannot be sent again too soon.
 * The pending session is a signed ticket bound to the user, so a code
 * can only finish the login it was created for.
 */

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

/** The pending-login cookie holds the ticket, not the full session. */
export const PENDING_COOKIE = "dey2day_pending";

function padCode(n: number): string {
  return String(n).padStart(6, "0");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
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

  const code = padCode(Math.floor(Math.random() * 1_000_000));
  const otpId = crypto.randomUUID();
  const nowIso = new Date(now).toISOString();
  const expiresIso = new Date(now + OTP_TTL_MS).toISOString();
  const codeHash = await sha256Hex(code);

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

  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM login_otps WHERE id = ?")
    .bind(input.otpId)
    .first<OtpRow>();
  if (!row || row.user_id !== input.userId) {
    return { ok: false, error: "کد تأیید معتبر نیست. دوباره وارد شوید.", status: 400 };
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: "کد تأیید منقضی شده است. کد تازه بگیرید.", status: 400 };
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "تعداد تلاش‌ها تمام شد. کد تازه بگیرید.", status: 429 };
  }

  const given = await sha256Hex(code);
  if (given !== row.code_hash) {
    await db
      .prepare("UPDATE login_otps SET attempts = attempts + 1 WHERE id = ?")
      .bind(row.id)
      .run();
    return { ok: false, error: "کد تأیید درست نیست.", status: 401 };
  }

  await db.prepare("DELETE FROM login_otps WHERE id = ?").bind(row.id).run();
  return { ok: true };
}
