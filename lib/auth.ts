import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getEnv } from "./cloudflare";
import { getDb } from "./db";
import { getPasswordHash, hashPassword, matchesPasswordHash } from "./admin-password";
import { getUserById, type UserRole } from "./users";
import type { Actor, Permission } from "./permissions";

export const SESSION_COOKIE = "dey2day_admin";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

/** Who is signed in, as carried by the session cookie. */
export interface Session {
  /** The user row; null for the single panel password. */
  userId: string | null;
  name: string;
  role: UserRole;
  permissions: Permission[];
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const DEV_SECRET = "dey2day-development-secret-change-me";
const DEV_PASSWORD = "dey2day";

/**
 * The signing secret. In production a missing or placeholder secret must
 * fail closed: with the known development secret anyone could forge an
 * owner session. Local development keeps the fallback.
 */
async function secret(): Promise<string> {
  const env = await getEnv();
  const value = env.AUTH_SECRET || "";
  if (process.env.NODE_ENV === "production") {
    if (!value || value === DEV_SECRET || value.length < 32) {
      throw new Error("AUTH_SECRET is not set to a strong value.");
    }
    return value;
  }
  return value || DEV_SECRET;
}

/**
 * Checks the single panel password.
 *
 * A password changed from the admin panel lives in the database as a salted
 * hash. Until then the ADMIN_PASSWORD secret is used.
 */
export async function checkPassword(input: string): Promise<boolean> {
  try {
    const stored = await getPasswordHash();
    if (stored) return await matchesPasswordHash(input, stored);
  } catch (error) {
    console.error("password lookup failed", error);
  }

  const env = await getEnv();
  // In production the weak default password never signs anyone in.
  if (process.env.NODE_ENV === "production" && !env.ADMIN_PASSWORD) return false;
  const expected = env.ADMIN_PASSWORD || DEV_PASSWORD;
  const [inputHash, expectedHash] = await Promise.all([sha256Hex(input), sha256Hex(expected)]);
  return constantTimeEqual(inputHash, expectedHash);
}

interface TokenPayload {
  exp: number;
  uid: string | null;
  name: string;
  role: UserRole;
  perms: Permission[];
  /** "pending" marks a first-step ticket; it is never a session. */
  purpose?: string;
  /** The login-code row this ticket belongs to. */
  otp?: string;
}

export async function createSessionToken(session: Session): Promise<string> {
  const payload: TokenPayload = {
    exp: Date.now() + SESSION_MAX_AGE * 1000,
    uid: session.userId,
    name: session.name,
    role: session.role,
    perms: session.permissions,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  return `${encoded}.${await sign(encoded, await secret())}`;
}

export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (!constantTimeEqual(signature, await sign(payload, await secret()))) return null;

  try {
    const decoded = new TextDecoder().decode(fromBase64Url(payload));
    const data = JSON.parse(decoded) as Partial<TokenPayload>;
    if (typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    if (data.purpose === "pending") return null;
    return {
      userId: typeof data.uid === "string" && data.uid ? data.uid : null,
      name: typeof data.name === "string" && data.name ? data.name : "مدیر",
      // A cookie from before users existed had no role; it was the owner.
      role: data.role === "staff" ? "staff" : "owner",
      permissions: Array.isArray(data.perms) ? data.perms : [],
    };
  } catch {
    return null;
  }
}


/** Short-lived ticket between the password step and the code step. */
export const PENDING_MAX_AGE = 600; // 10 minutes

export async function createPendingToken(session: Session, otpId: string): Promise<string> {
  const payload: TokenPayload = {
    exp: Date.now() + PENDING_MAX_AGE * 1000,
    uid: session.userId,
    name: session.name,
    role: session.role,
    perms: session.permissions,
    purpose: "pending",
    otp: otpId,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  return `${encoded}.${await sign(encoded, await secret())}`;
}

export async function readPendingToken(token: string | undefined): Promise<{ session: Session; otpId: string } | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (!constantTimeEqual(signature, await sign(payload, await secret()))) return null;
  try {
    const decoded = new TextDecoder().decode(fromBase64Url(payload));
    const data = JSON.parse(decoded) as Partial<TokenPayload>;
    if (data.purpose !== "pending") return null;
    if (typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    if (typeof data.otp !== "string" || !data.otp) return null;
    return {
      session: {
        userId: typeof data.uid === "string" && data.uid ? data.uid : null,
        name: typeof data.name === "string" && data.name ? data.name : "مدیر",
        role: data.role === "staff" ? "staff" : "owner",
        permissions: Array.isArray(data.perms) ? data.perms : [],
      },
      otpId: data.otp,
    };
  } catch {
    return null;
  }
}

/**
 * The owner-set panic password («رمز زاپاس»).
 *
 * When mail is down, an owner can still sign in with this instead of a
 * code. It is stored only as a hash. Only a session that came from the
 * panel password (the owner with no user row) may change it.
 */
const BACKUP_KEY = "backup_password_hash";

export async function backupPasswordOptions() {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: PENDING_MAX_AGE,
  };
}

export async function getBackupPasswordHash(): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT value FROM settings WHERE `key` = ?")
    .bind(BACKUP_KEY)
    .first<{ value: string }>();
  return row?.value ? row.value : null;
}

export async function setBackupPassword(password: string): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(BACKUP_KEY, await hashPassword(password), new Date().toISOString())
    .run();
}

export async function checkBackupPassword(input: string): Promise<boolean> {
  if (!input) return false;
  const stored = await getBackupPasswordHash();
  if (!stored) return false;
  return matchesPasswordHash(input, stored);
}

export function hasPermission(session: Session, permission: Permission): boolean {
  if (session.role === "owner") return true;
  return session.permissions.includes(permission);
}

/** The name saved on every record this session creates. */
export function actorOf(session: Session): Actor {
  return { id: session.userId ?? "", name: session.name };
}

/** Reads the session cookie and checks that the user is still active. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const session = await readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  // A removed or blocked user loses access before the cookie expires.
  if (session.userId) {
    const user = await getUserById(session.userId);
    if (!user || !user.isActive) return null;
    return {
      userId: user.id,
      name: user.name,
      role: user.role,
      permissions: user.role === "owner" ? session.permissions : user.permissions,
    };
  }

  return session;
}

/** Reads and verifies the admin session cookie. */
export async function isAuthenticated(): Promise<boolean> {
  return (await getSession()) !== null;
}

export type Access = { ok: true; session: Session } | { ok: false; response: NextResponse };

/** Access check for an API route: signed in, and allowed to use this part. */
export async function guard(permission?: Permission): Promise<Access> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 }),
    };
  }
  if (permission && !hasPermission(session, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "برای این کار دسترسی ندارید." },
        { status: 403 },
      ),
    };
  }
  return { ok: true, session };
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
