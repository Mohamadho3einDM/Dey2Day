import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * On this host the Passenger panel injects stale env values that win over
 * Next.js's own `.env.production` loading. So the app reads that file
 * itself (once) and lets its values override the injected ones for the
 * keys it contains. Values already correct in the panel stay untouched
 * because they are simply not listed in the file.
 */
function loadAppEnvFile(): void {
  const path = join(process.cwd(), ".env.production");
  if (!existsSync(path)) return;
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return;
  }
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadAppEnvFile();

/**
 * Small D1-shaped wrapper over a MySQL pool.
 *
 * The rest of the app was written against the D1 API (`prepare().bind().first()`,
 * `all()`, `run()` and `batch()`), so the queries stay as they are and this file
 * turns the SQLite dialect into MySQL where the two differ.
 *
 * ACID notes:
 * - All tables use InnoDB, which gives atomic commit/rollback and durability
 *   (a committed transaction survives a crash when the server keeps its
 *   default `innodb_flush_log_at_trx_commit = 1` and `sync_binlog = 1`).
 * - Multi-step writes run inside `withTransaction(...)`: either every
 *   statement commits or none of them does (atomicity).
 * - Sessions run at REPEATABLE READ, and code that checks a remaining balance
 *   locks the invoice rows with `SELECT ... FOR UPDATE` before it writes, so
 *   two requests cannot both spend the same money (isolation).
 * - A deadlock or lock-wait timeout retries the whole transaction a few
 *   times instead of failing the request.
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
    // One statement per query, so a value can never smuggle a second
    // statement (e.g. a stacked DROP) past the placeholders.
    multipleStatements: false,
  });

  // Every new session keeps strict checks on, so a bad write fails inside its
  // transaction instead of storing a rounded or orphaned row. The pooled
  // connection event is callback-style (its query() is not a promise), so run
  // the SET through the promise pool instead of awaiting it there.
  pool.on("connection", () => {
    pool!
      .query(
        "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION', foreign_key_checks = 1",
      )
      .catch(() => {
        // Best effort: defaults already enforce this on MySQL 8.
      });
  });

  return pool;
}

/**
 * Throw this inside `withTransaction` to roll everything back and return a
 * ready-made result (for example a validation error) to the caller.
 */
export class TxAbort<T> extends Error {
  readonly value: T;

  constructor(value: T) {
    super("Transaction rolled back on purpose.");
    this.value = value;
  }
}

/** MySQL error numbers that mean "try the transaction again". */
const RETRYABLE = new Set([1205, 1213]); // lock wait timeout, deadlock

function isRetryable(error: unknown): boolean {
  const code = (error as { errno?: number })?.errno;
  return code !== undefined && RETRYABLE.has(code);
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

  // UNIQUE KEY ..., INDEX ... — MariaDB rejects an INDEX after a UNIQUE KEY
  // in the same CREATE TABLE without a comma (same rule as CHECK after it).
  out = out.replace(
    /(UNIQUE\s+KEY\s+\w+\s*\([^)]+\))\s+(?=(?:INDEX|KEY)\s)/gi,
    "$1,",
  );
  // ... and an INDEX behind a CHECK in the same table needs one too.
  out = out.replace(
    /(CHECK\s*\([^()]*\))\s+(?=(?:INDEX|KEY|CONSTRAINT)\s)/gi,
    "$1,",
  );

  return out;
}

/** MySQL error codes that mean "this object is already there". */
const ALREADY_THERE = new Set([1050, 1061]);

type Executor = (
  sql: string,
  params: unknown[],
) => Promise<RowDataPacket[] | ResultSetHeader>;

async function executeOn(
  target: Pool | PoolConnection,
  sql: string,
  params: unknown[],
): Promise<RowDataPacket[] | ResultSetHeader> {
  const statement = toMySql(sql);
  try {
    const [result] = await target.query(statement, params);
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
  private readonly executor?: Executor;

  constructor(sql: string, params: unknown[] = [], executor?: Executor) {
    this.sql = sql;
    this.params = params;
    this.executor = executor;
  }

  bind(...params: unknown[]): MySqlStatement {
    return new MySqlStatement(this.sql, params.map(normalize), this.executor);
  }

  private execute(): Promise<RowDataPacket[] | ResultSetHeader> {
    return this.executor
      ? this.executor(this.sql, this.params)
      : executeOn(getPool(), this.sql, this.params);
  }

  async first<T = AppRow>(): Promise<T | null> {
    const rows = (await this.execute()) as RowDataPacket[];
    return (rows[0] as T) ?? null;
  }

  async all<T = AppRow>(): Promise<{ results: T[]; success: true }> {
    const rows = (await this.execute()) as RowDataPacket[];
    return { results: rows as T[], success: true };
  }

  async run(): Promise<{ success: true; meta: { changes: number; last_row_id: number } }> {
    const result = (await this.execute()) as ResultSetHeader;
    return {
      success: true,
      meta: { changes: result.affectedRows ?? 0, last_row_id: result.insertId ?? 0 },
    };
  }
}

/**
 * The connection handed to every query, with the D1 methods the app calls.
 * A pool-bound instance runs each statement on its own; the instance handed
 * to a `withTransaction` callback is bound to one connection until commit.
 */
export class MySqlDatabase {
  private readonly connection: PoolConnection | null;

  constructor(connection: PoolConnection | null = null) {
    this.connection = connection;
  }

  /** True when this handle already sits inside an open transaction. */
  get inTransaction(): boolean {
    return this.connection !== null;
  }

  prepare(sql: string): MySqlStatement {
    if (!this.connection) return new MySqlStatement(sql);
    const connection = this.connection;
    return new MySqlStatement(sql, [], (statement, params) =>
      executeOn(connection, statement, params),
    );
  }

  /**
   * Runs `work` on one connection inside one transaction.
   * - Normal return: commit. Throw: rollback and rethrow.
   * - `throw new TxAbort(value)`: rollback and return `value`.
   * - Deadlock / lock wait: the whole callback runs again (up to 3 tries),
   *   so the callback must only use the `tx` handle it receives.
   * - Called on a handle that is already in a transaction: joins it.
   */
  async withTransaction<T>(work: (tx: MySqlDatabase) => Promise<T>): Promise<T> {
    if (this.connection) return work(this);

    const maxAttempts = 3;
    for (let attempt = 1; ; attempt++) {
      const connection = await getPool().getConnection();
      try {
        await connection.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
        await connection.beginTransaction();
        const tx = new MySqlDatabase(connection);
        const result = await work(tx);
        await connection.commit();
        return result;
      } catch (error) {
        try {
          await connection.rollback();
        } catch {
          // The connection is broken; releasing it returns a clean one later.
        }
        if (error instanceof TxAbort) return error.value as T;
        if (isRetryable(error) && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 40 * attempt));
          continue;
        }
        throw error;
      } finally {
        connection.release();
      }
    }
  }

  /** Runs the statements in order inside one transaction. */
  async batch(statements: MySqlStatement[]): Promise<void> {
    if (statements.length === 0) return;
    if (this.connection) {
      for (const statement of statements) await statement.run();
      return;
    }
    // Bootstrap batches (CREATE TABLE IF NOT EXISTS, seed inserts) must keep
    // the old behaviour: one connection, one transaction, and "already
    // there" errors ignored instead of failing the whole batch. Going
    // through withTransaction would also run SET TRANSACTION, which MySQL
    // rejects inside its own implicit commit of a DDL statement.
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
      try {
        await connection.rollback();
      } catch {
        // Broken connection; releasing it returns a clean one later.
      }
      throw error;
    } finally {
      connection.release();
    }
  }
}

/** Runs `work` in a fresh transaction on the shared pool. */
export async function withTransaction<T>(
  work: (tx: MySqlDatabase) => Promise<T>,
): Promise<T> {
  return new MySqlDatabase().withTransaction(work);
}
