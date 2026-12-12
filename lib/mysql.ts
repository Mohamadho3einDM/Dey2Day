import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

/**
 * Small D1-shaped wrapper over a MySQL pool.
 *
 * The rest of the app was written against the D1 API (`prepare().bind().first()`,
 * `all()`, `run()` and `batch()`), so the queries stay as they are and this file
 * turns the SQLite dialect into MySQL where the two differ.
 */

export interface AppRow {
  [column: string]: unknown;
}

let pool: Pool | null = null;

/** Reads the connection settings from the environment once. */
export function getPool(): Pool {
  if (pool) return pool;

  pool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "",
    charset: "utf8mb4_unicode_ci",
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_SIZE || 5),
    dateStrings: true,
    timezone: "Z",
  });

  return pool;
}

/** Turns booleans and dates into values MySQL stores without complaint. */
function normalize(value: unknown): unknown {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  return value;
}

/**
 * SQLite and MySQL spell a few statements differently.
 * Every query in the app goes through here, so only these cases are handled.
 */
export function toMySql(sql: string): string {
  let out = sql;

  out = out.replace(/\bINSERT\s+OR\s+IGNORE\b/gi, "INSERT IGNORE");
  out = out.replace(/\bINSERT\s+OR\s+REPLACE\b/gi, "REPLACE");

  // ON CONFLICT (a, b) DO NOTHING
  out = out.replace(
    /ON\s+CONFLICT\s*\(([^)]+)\)\s*DO\s+NOTHING/gi,
    (_match, columns: string) =>
      `ON DUPLICATE KEY UPDATE ${columns
        .split(",")
        .map((column) => column.trim())
        .map((column) => `${column} = ${column}`)
        .join(", ")}`,
  );

  // ON CONFLICT (a) DO UPDATE SET value = excluded.value
  out = out.replace(/ON\s+CONFLICT\s*\([^)]*\)\s*DO\s+UPDATE\s+SET/gi, "ON DUPLICATE KEY UPDATE");
  out = out.replace(/\bexcluded\.(\w+)/gi, "VALUES($1)");

  out = out.replace(/datetime\('now'\)/gi, "CURRENT_TIMESTAMP");

  // MySQL has no CREATE INDEX IF NOT EXISTS; a duplicate index name is ignored below.
  out = out.replace(
    /\bCREATE\s+(UNIQUE\s+)?INDEX\s+IF\s+NOT\s+EXISTS\b/gi,
    (_match, unique: string | undefined) => `CREATE ${unique || ""}INDEX`,
  );

  return out;
}

/** MySQL error codes that mean "this object is already there". */
const ALREADY_THERE = new Set([1050, 1061]);

async function execute(sql: string, params: unknown[]): Promise<RowDataPacket[] | ResultSetHeader> {
  const statement = toMySql(sql);
  try {
    const [result] = await getPool().query(statement, params);
    return result as RowDataPacket[] | ResultSetHeader;
  } catch (error) {
    const code = (error as { errno?: number }).errno;
    if (code && ALREADY_THERE.has(code)) return { affectedRows: 0 } as ResultSetHeader;
    throw error;
  }
}

/** One prepared statement, in the shape D1 returns to its callers. */
export class MySqlStatement {
  readonly sql: string;
  readonly params: unknown[];

  constructor(sql: string, params: unknown[] = []) {
    this.sql = sql;
    this.params = params;
  }

  bind(...params: unknown[]): MySqlStatement {
    return new MySqlStatement(this.sql, params.map(normalize));
  }

  async first<T = AppRow>(): Promise<T | null> {
    const rows = (await execute(this.sql, this.params)) as RowDataPacket[];
    return (rows[0] as T) ?? null;
  }

  async all<T = AppRow>(): Promise<{ results: T[]; success: true }> {
    const rows = (await execute(this.sql, this.params)) as RowDataPacket[];
    return { results: rows as T[], success: true };
  }

  async run(): Promise<{ success: true; meta: { changes: number; last_row_id: number } }> {
    const result = (await execute(this.sql, this.params)) as ResultSetHeader;
    return {
      success: true,
      meta: { changes: result.affectedRows ?? 0, last_row_id: result.insertId ?? 0 },
    };
  }
}

/** The connection handed to every query, with the D1 methods the app calls. */
export class MySqlDatabase {
  prepare(sql: string): MySqlStatement {
    return new MySqlStatement(sql);
  }

  /** Runs the statements in order inside one transaction. */
  async batch(statements: MySqlStatement[]): Promise<void> {
    if (statements.length === 0) return;

    const connection = await getPool().getConnection();
    try {
      await connection.beginTransaction();
      for (const statement of statements) {
        try {
          await connection.query(toMySql(statement.sql), statement.params);
        } catch (error) {
          const code = (error as { errno?: number }).errno;
          if (!code || !ALREADY_THERE.has(code)) throw error;
        }
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}
