import { getDb } from "./db";
import { TxAbort, type MySqlDatabase } from "./mysql";
import type { Actor } from "./permissions";
import type { Session } from "./auth";
import { clampText, normalizeIsoDate, parseQuantity, todayIso } from "./accounting/utils";

export type AttendanceKind = "self" | "guest";

export interface AttendanceRecord {
  id: string;
  kind: AttendanceKind;
  userId: string;
  personName: string;
  /** Tehran business day, ISO YYYY-MM-DD. */
  workDate: string;
  /** Exact check-in moment (ISO timestamp); empty for guests. */
  checkInAt: string;
  /** Exact check-out moment (ISO timestamp); empty when not checked out. */
  checkOutAt: string;
  /** Worked hours; computed for self rows at check-out, typed for guests. */
  hours: number;
  note: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

interface AttendanceRow {
  id: string;
  kind: string;
  user_id: string;
  person_name: string;
  work_date: string;
  check_in_at: string;
  check_out_at: string;
  hours: number | string;
  note: string;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

function mapRecord(row: AttendanceRow): AttendanceRecord {
  return {
    id: row.id,
    kind: row.kind === "guest" ? "guest" : "self",
    userId: row.user_id ?? "",
    personName: row.person_name ?? "",
    workDate: row.work_date ?? "",
    checkInAt: row.check_in_at ?? "",
    checkOutAt: row.check_out_at ?? "",
    hours: Number(row.hours ?? 0),
    note: row.note ?? "",
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The stable owner key of a self row. The panel-password owner has no user row. */
export function selfUserIdOf(session: Session): string {
  return session.userId ?? "panel-owner";
}

export function selfKeyOf(userId: string, workDate: string): string {
  return `${userId}|${workDate}`;
}

function roundedHours(ms: number): number {
  return Math.max(0, Math.round((ms / 3_600_000) * 100) / 100);
}

export type AttendanceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; status: number };

/** Lists attendance rows, newest first. With `userId`, only that user's own rows. */
export async function listAttendance(
  options: { userId?: string; limit?: number } = {},
): Promise<AttendanceRecord[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (options.userId) {
    where.push("kind = 'self' AND user_id = ?");
    params.push(options.userId);
  }

  let sql = "SELECT * FROM attendance_records";
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY work_date DESC, created_at DESC";
  const limit = Math.min(Math.max(Math.floor(options.limit ?? 60), 1), 1000);
  sql += " LIMIT ?";
  params.push(limit);

  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<AttendanceRow>();
  return results.map(mapRecord);
}

/** Lists every attendance row whose work day falls inside [from, to]. */
export async function listAttendanceRange(
  from: string,
  to: string,
): Promise<AttendanceRecord[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT * FROM attendance_records
       WHERE work_date >= ? AND work_date <= ?
       ORDER BY work_date DESC, created_at DESC
       LIMIT 20000`,
    )
    .bind(from, to)
    .all<AttendanceRow>();
  return results.map(mapRecord);
}

/** First day of the Iranian week (Saturday) that contains the given day. */
export function weekStartIso(base = todayIso()): string {
  const date = new Date(`${base}T00:00:00Z`);
  const offset = (date.getUTCDay() + 1) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

async function readRowOn(tx: MySqlDatabase, id: string): Promise<AttendanceRecord | null> {
  const row = await tx
    .prepare("SELECT * FROM attendance_records WHERE id = ?")
    .bind(id)
    .first<AttendanceRow>();
  return row ? mapRecord(row) : null;
}

/** Records the signed-in user's check-in for today at the server time. */
export async function checkInSelf(
  session: Session,
): Promise<AttendanceResult<AttendanceRecord>> {
  const db = await getDb();
  const userId = selfUserIdOf(session);
  const workDate = todayIso();
  const key = selfKeyOf(userId, workDate);

  return db.withTransaction(async (tx) => {
    const existing = await tx
      .prepare("SELECT * FROM attendance_records WHERE self_key = ? FOR UPDATE")
      .bind(key)
      .first<AttendanceRow>();

    const now = new Date().toISOString();
    if (existing) {
      if (existing.check_in_at) {
        throw new TxAbort<AttendanceResult<AttendanceRecord>>({
          ok: false,
          error: "ورود امروز قبلاً ثبت شده است.",
          status: 409,
        });
      }
      await tx
        .prepare(
          "UPDATE attendance_records SET check_in_at = ?, person_name = ?, updated_at = ? WHERE id = ?",
        )
        .bind(now, session.name, now, existing.id)
        .run();
      const row = await readRowOn(tx, existing.id);
      if (!row) {
        throw new TxAbort<AttendanceResult<AttendanceRecord>>({
          ok: false,
          error: "ثبت ورود ناموفق بود.",
          status: 500,
        });
      }
      return { ok: true, value: row } as const;
    }

    const id = crypto.randomUUID();
    await tx
      .prepare(
        `INSERT INTO attendance_records
           (id, kind, self_key, user_id, person_name, work_date, check_in_at, check_out_at,
            hours, note, created_by, created_by_name, created_at, updated_at)
         VALUES (?, 'self', ?, ?, ?, ?, ?, '', 0, '', ?, ?, ?, ?)`,
      )
      .bind(
        id,
        key,
        userId,
        session.name,
        workDate,
        now,
        session.userId ?? "",
        session.name,
        now,
        now,
      )
      .run();
    const row = await readRowOn(tx, id);
    if (!row) {
      throw new TxAbort<AttendanceResult<AttendanceRecord>>({
        ok: false,
        error: "ثبت ورود ناموفق بود.",
        status: 500,
      });
    }
    return { ok: true, value: row } as const;
  });
}

/** Records the signed-in user's check-out for today at the server time. */
export async function checkOutSelf(
  session: Session,
): Promise<AttendanceResult<AttendanceRecord>> {
  const db = await getDb();
  const userId = selfUserIdOf(session);
  const workDate = todayIso();
  const key = selfKeyOf(userId, workDate);

  return db.withTransaction(async (tx) => {
    const existing = await tx
      .prepare("SELECT * FROM attendance_records WHERE self_key = ? FOR UPDATE")
      .bind(key)
      .first<AttendanceRow>();

    if (!existing || !existing.check_in_at) {
      throw new TxAbort<AttendanceResult<AttendanceRecord>>({
        ok: false,
        error: "اول ورود امروز را ثبت کنید.",
        status: 400,
      });
    }
    if (existing.check_out_at) {
      throw new TxAbort<AttendanceResult<AttendanceRecord>>({
        ok: false,
        error: "خروج امروز قبلاً ثبت شده است.",
        status: 409,
      });
    }

    const now = new Date().toISOString();
    const started = new Date(existing.check_in_at).getTime();
    const ended = new Date(now).getTime();
    const hours = Number.isFinite(started) && Number.isFinite(ended)
      ? roundedHours(Math.max(0, ended - started))
      : 0;

    await tx
      .prepare(
        "UPDATE attendance_records SET check_out_at = ?, hours = ?, person_name = ?, updated_at = ? WHERE id = ?",
      )
      .bind(now, hours, session.name, now, existing.id)
      .run();
    const row = await readRowOn(tx, existing.id);
    if (!row) {
      throw new TxAbort<AttendanceResult<AttendanceRecord>>({
        ok: false,
        error: "ثبت خروج ناموفق بود.",
        status: 500,
      });
    }
    return { ok: true, value: row } as const;
  });
}

export interface GuestAttendanceInput {
  personName: string;
  workDate: string;
  hours: number;
  note: string;
}

export function validateGuestAttendanceInput(
  raw: unknown,
): { ok: true; value: GuestAttendanceInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های ارسالی معتبر نیست." };
  }
  const data = raw as Record<string, unknown>;

  const personName = clampText(data.personName, 120);
  if (personName.length < 2) {
    return { ok: false, error: "نام و نام خانوادگی را وارد کنید." };
  }

  const workDate = normalizeIsoDate(data.workDate);
  if (!workDate) return { ok: false, error: "تاریخ را کامل وارد کنید." };

  const hours = parseQuantity(data.hours);
  if (!(hours > 0) || hours > 1000) {
    return { ok: false, error: "مدت کارکرد (ساعت) باید بزرگ‌تر از صفر باشد." };
  }

  return {
    ok: true,
    value: {
      personName,
      workDate,
      hours: Math.round(hours * 100) / 100,
      note: clampText(data.note, 500),
    },
  };
}

/** Adds an outside worker's record; only a manager calls this. */
export async function createGuestAttendance(
  input: GuestAttendanceInput,
  actor: Actor,
): Promise<AttendanceResult<AttendanceRecord>> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO attendance_records
         (id, kind, self_key, user_id, person_name, work_date, check_in_at, check_out_at,
          hours, note, created_by, created_by_name, created_at, updated_at)
       VALUES (?, 'guest', NULL, '', ?, ?, '', '', ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.personName,
      input.workDate,
      input.hours,
      input.note,
      actor.id,
      actor.name,
      now,
      now,
    )
    .run();
  const row = await readRowOn(db, id);
  if (!row) return { ok: false, error: "ثبت تردد مهمان ناموفق بود.", status: 500 };
  return { ok: true, value: row };
}

export async function deleteAttendance(id: string): Promise<AttendanceResult<null>> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT id FROM attendance_records WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!row) return { ok: false, error: "رکورد تردد پیدا نشد.", status: 404 };
  await db.prepare("DELETE FROM attendance_records WHERE id = ?").bind(id).run();
  return { ok: true, value: null };
}
