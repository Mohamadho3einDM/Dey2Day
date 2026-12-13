import { getDb } from "./db";
import { TxAbort, type MySqlDatabase } from "./mysql";
import { hashPassword, matchesPasswordHash } from "./admin-password";
import {
  PERMISSIONS,
  cleanPermissions,
  type Permission,
} from "./permissions";

/**
 * Panel users.
 *
 * Every user has a username, a salted password hash and a permission list.
 * The owner role always has full access. The single panel password that was
 * used before user accounts still works as the owner, so nothing breaks.
 */

export type UserRole = "owner" | "staff";

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  /** Where the login code goes. Empty until the owner fills it in. */
  email: string;
  role: UserRole;
  permissions: Permission[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserRow {
  id: string;
  username: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  permissions: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

function parsePermissions(raw: string): Permission[] {
  try {
    return cleanPermissions(JSON.parse(raw));
  } catch {
    return [];
  }
}

function mapUser(row: UserRow): AdminUser {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    email: typeof row.email === "string" ? row.email : "",
    role: row.role === "owner" ? "owner" : "staff",
    permissions: parsePermissions(row.permissions),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listUsers(): Promise<AdminUser[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT * FROM admin_users ORDER BY role ASC, created_at ASC")
    .all<UserRow>();
  return results.map(mapUser);
}

export async function countUsers(): Promise<number> {
  const db = await getDb();
  const row = await db.prepare("SELECT COUNT(*) AS count FROM admin_users").first<{
    count: number;
  }>();
  return Number(row?.count ?? 0);
}

export async function getUserById(id: string): Promise<AdminUser | null> {
  if (!id) return null;
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM admin_users WHERE id = ?")
    .bind(id)
    .first<UserRow>();
  return row ? mapUser(row) : null;
}

export async function findUserByUsername(username: string): Promise<AdminUser | null> {
  const clean = username.trim().toLowerCase();
  if (!clean) return null;
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM admin_users WHERE username = ?")
    .bind(clean)
    .first<UserRow>();
  return row ? mapUser(row) : null;
}

/** The active user with this password, or null. */
export async function verifyUserPassword(
  username: string,
  password: string,
): Promise<AdminUser | null> {
  const clean = username.trim().toLowerCase();
  if (!clean || !password) return null;
  const db = await getDb();
  const row = await db
    .prepare("SELECT * FROM admin_users WHERE username = ? AND is_active = 1")
    .bind(clean)
    .first<UserRow>();
  if (!row) return null;
  if (!(await matchesPasswordHash(password, row.password_hash))) return null;
  return mapUser(row);
}

export interface UserInput {
  username: string;
  name: string;
  email?: string;
  password: string;
  role: UserRole;
  permissions: Permission[];
  isActive: boolean;
}

export type UserMutation =
  | { ok: true; user: AdminUser }
  | { ok: false; error: string; status: number };

const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;
const MIN_PASSWORD_LENGTH = 8;

function usernameProblem(username: string): string | null {
  if (!USERNAME_PATTERN.test(username)) {
    return "نام کاربری باید ۳ تا ۳۲ کاراکتر باشد: حرف انگلیسی کوچک، رقم، نقطه، خط تیره.";
  }
  return null;
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Reads a user form; `partial` leaves out fields that are not sent. */
export function parseUserInput(
  raw: unknown,
  options: { partial?: boolean } = {},
): { ok: true; value: Partial<UserInput> } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های ارسالی معتبر نیست." };
  }
  const data = raw as Record<string, unknown>;
  const value: Partial<UserInput> = {};

  if (!options.partial || data.username !== undefined) {
    const username = typeof data.username === "string" ? data.username.trim().toLowerCase() : "";
    const problem = usernameProblem(username);
    if (problem) return { ok: false, error: problem };
    value.username = username;
  }

  if (!options.partial || data.name !== undefined) {
    const name = typeof data.name === "string" ? data.name.trim().slice(0, 120) : "";
    if (name.length < 2) return { ok: false, error: "نام کاربر را وارد کنید." };
    value.name = name;
  }

  if (!options.partial || data.email !== undefined) {
    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    if (email && !EMAIL_PATTERN.test(email)) {
      return { ok: false, error: "ایمیل معتبر نیست." };
    }
    value.email = email;
  }

  const password = typeof data.password === "string" ? data.password : "";
  if (!options.partial || password) {
    if (password.length < MIN_PASSWORD_LENGTH) {
      return {
        ok: false,
        error: `گذرواژه باید دست‌کم ${MIN_PASSWORD_LENGTH} کاراکتر باشد.`,
      };
    }
    if (password.length > 200) return { ok: false, error: "گذرواژه بیش از حد بلند است." };
    value.password = password;
  }

  if (!options.partial || data.role !== undefined) {
    value.role = data.role === "owner" ? "owner" : "staff";
  }

  if (!options.partial || data.permissions !== undefined) {
    value.permissions = value.role === "owner" ? [...PERMISSIONS] : cleanPermissions(data.permissions);
  }

  if (!options.partial || data.isActive !== undefined) {
    value.isActive = data.isActive !== false;
  }

  return { ok: true, value };
}

export async function createUser(input: UserInput): Promise<UserMutation> {
  if (await findUserByUsername(input.username)) {
    return { ok: false, error: "این نام کاربری قبلاً ثبت شده است.", status: 409 };
  }

  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const permissions = input.role === "owner" ? [...PERMISSIONS] : input.permissions;

  await db
    .prepare(
            `INSERT INTO admin_users
         (id, username, name, email, password_hash, role, permissions, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.username,
      input.name,
      (input.email ?? "").trim().toLowerCase(),
      await hashPassword(input.password),
      input.role,
      JSON.stringify(permissions),
      input.isActive ? 1 : 0,
      now,
      now,
    )
    .run();

  const created = await getUserById(id);
  if (!created) return { ok: false, error: "کاربر ساخته شد اما بازیابی نشد.", status: 500 };
  return { ok: true, user: created };
}

/** Active owners other than this one; the last owner cannot be locked out. */
async function otherActiveOwnersOn(db: MySqlDatabase, id: string): Promise<number> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS count FROM admin_users WHERE role = 'owner' AND is_active = 1 AND id <> ?",
    )
    .bind(id)
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

export async function updateUser(
  id: string,
  patch: Partial<UserInput>,
): Promise<UserMutation> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const existingRow = await tx
      .prepare("SELECT * FROM admin_users WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<UserRow>();
    if (!existingRow) {
      throw new TxAbort<UserMutation>({ ok: false, error: "کاربر پیدا نشد.", status: 404 });
    }
    const existing = mapUser(existingRow);

    if (patch.username && patch.username !== existing.username) {
      const taken = await tx
        .prepare("SELECT id FROM admin_users WHERE username = ? AND id <> ?")
        .bind(patch.username, id)
        .first<{ id: string }>();
      if (taken) {
        throw new TxAbort<UserMutation>({
          ok: false,
          error: "این نام کاربری قبلاً ثبت شده است.",
          status: 409,
        });
      }
    }

    const role = patch.role ?? existing.role;
    const isActive = patch.isActive ?? existing.isActive;
    const losesOwner = existing.role === "owner" && (!isActive || role !== "owner");
    if (losesOwner && (await otherActiveOwnersOn(tx, id)) === 0) {
      throw new TxAbort<UserMutation>({
        ok: false,
        error: "این تنها مدیر فعال است؛ ابتدا مدیر دیگری بسازید.",
        status: 409,
      });
    }

    const permissions =
      role === "owner" ? [...PERMISSIONS] : (patch.permissions ?? existing.permissions);
    const sets = [
      "username = ?",
      "name = ?",
      "email = ?",
      "role = ?",
      "permissions = ?",
      "is_active = ?",
      "updated_at = ?",
    ];
    const values: unknown[] = [
      patch.username ?? existing.username,
      patch.name ?? existing.name,
      (patch.email ?? existing.email).trim().toLowerCase(),
      role,
      JSON.stringify(permissions),
      isActive ? 1 : 0,
      new Date().toISOString(),
    ];

    if (patch.password) {
      sets.push("password_hash = ?");
      values.push(await hashPassword(patch.password));
    }

    values.push(id);
    try {
      await tx
        .prepare(`UPDATE admin_users SET ${sets.join(", ")} WHERE id = ?`)
        .bind(...values)
        .run();
    } catch (error) {
      const errno = (error as { errno?: number })?.errno;
      if (errno === 1062) {
        throw new TxAbort<UserMutation>({
          ok: false,
          error: "این نام کاربری قبلاً ثبت شده است.",
          status: 409,
        });
      }
      throw error;
    }

    const updatedRow = await tx
      .prepare("SELECT * FROM admin_users WHERE id = ?")
      .bind(id)
      .first<UserRow>();
    if (!updatedRow) {
      throw new TxAbort<UserMutation>({
        ok: false,
        error: "ویرایش کاربر ناموفق بود.",
        status: 500,
      });
    }
    return { ok: true, user: mapUser(updatedRow) } satisfies UserMutation;
  });
}
