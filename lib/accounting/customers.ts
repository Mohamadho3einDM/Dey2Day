import type { MySqlDatabase } from "../mysql";
import { TxAbort } from "../mysql";
import { getDb } from "@/lib/db";
import { nextSequenceNumber } from "./schema";
import { escapeLike } from "../sql-safety";
import type { Actor } from "../permissions";
import type { Customer, CustomerInput } from "./types";

interface CustomerRow {
  id: string;
  code: string;
  kind: string;
  name: string;
  phone: string;
  phone2: string;
  card_number: string;
  address: string;
  address2: string;
  note: string;
  national_id: string;
  registration_number: string;
  economic_code: string;
  postal_code: string;
  is_deleted: number;
  created_by_name: string;
  created_at: string;
  updated_at: string;
  balance: number;
  invoice_count: number;
}

// Outstanding money is the unpaid remainder of every sold invoice, the same
// figure the invoice list shows (linked receipts and multi-invoice
// allocations both reduce it). Paid-out money never adds to it.
const SELECT_CUSTOMERS = `
  SELECT c.*,
         COALESCE((
           SELECT SUM(GREATEST(
                       i.total
                       - COALESCE((
                           SELECT SUM(p.amount) FROM payments p
                            WHERE p.invoice_id = i.id AND p.direction = 'in'
                         ), 0)
                       - COALESCE((
                           SELECT SUM(a.amount) FROM payment_allocations a
                            WHERE a.invoice_id = i.id
                         ), 0),
                       0))
             FROM invoices i
            WHERE i.customer_id = c.id
              AND i.status IN ('registered', 'issued', 'delivered', 'debt', 'settled')
         ), 0) AS balance,
         (
           SELECT COUNT(*) FROM invoices i WHERE i.customer_id = c.id
         ) AS invoice_count
    FROM customers c`;

function mapCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    code: row.code ?? "",
    kind:
      row.kind === "store" || row.kind === "company" ? (row.kind as Customer["kind"]) : "person",
    name: row.name,
    phone: row.phone ?? "",
    phone2: row.phone2 ?? "",
    cardNumber: row.card_number ?? "",
    address: row.address ?? "",
    address2: row.address2 ?? "",
    note: row.note,
    nationalId: row.national_id ?? "",
    registrationNumber: row.registration_number ?? "",
    economicCode: row.economic_code ?? "",
    postalCode: row.postal_code ?? "",
    isDeleted: Boolean(row.is_deleted),
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    balance: Number(row.balance ?? 0),
    invoiceCount: Number(row.invoice_count ?? 0),
  };
}

/** The next free code, shaped like C-1001. */
export async function nextCustomerCode(db: MySqlDatabase): Promise<string> {
  if (!db.inTransaction) {
    const value = await nextSequenceNumber(db, "customers");
    return `C-${value}`;
  }
  const value = await nextSequenceNumber(db, "customers");
  return `C-${value}`;
}

export interface CustomerListOptions {
  /** The customer page shows deleted names so the owner can restore them. */
  includeDeleted?: boolean;
}

export async function listCustomers(
  q?: string,
  options: CustomerListOptions = {},
): Promise<Customer[]> {
  const db = await getDb();
  const search = q?.trim();
  const where: string[] = [];
  if (search) {
    where.push("(c.name LIKE ? ESCAPE '\' OR c.phone LIKE ? ESCAPE '\' OR c.phone2 LIKE ? ESCAPE '\' OR c.code LIKE ? ESCAPE '\')");
  }
  if (!options.includeDeleted) where.push("c.is_deleted = 0");
  const sql = `${SELECT_CUSTOMERS}${
    where.length > 0 ? ` WHERE ${where.join(" AND ")}` : ""
  } ORDER BY c.code ASC, c.name ASC`;
  const statement = db.prepare(sql);
  const { results } = await (search
    ? statement.bind(`%${escapeLike(search)}%`, `%${escapeLike(search)}%`, `%${escapeLike(search)}%`, `%${escapeLike(search)}%`)
    : statement
  ).all<CustomerRow>();
  return results.map(mapCustomer);
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const db = await getDb();
  return getCustomerOn(db, id);
}

/** Same read through the caller's own handle, so a transaction sees its writes. */
export async function getCustomerOn(db: MySqlDatabase, id: string): Promise<Customer | null> {
  const row = await db
    .prepare(`${SELECT_CUSTOMERS} WHERE c.id = ?`)
    .bind(id)
    .first<CustomerRow>();
  return row ? mapCustomer(row) : null;
}

export async function findCustomerByCode(code: string): Promise<Customer | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_CUSTOMERS} WHERE c.code = ?`)
    .bind(trimmed)
    .first<CustomerRow>();
  return row ? mapCustomer(row) : null;
}

export type CustomerMutation =
  | { ok: true; customer: Customer }
  | { ok: false; error: string; status: number };

async function codeIsTaken(db: MySqlDatabase, code: string, exceptId?: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT id FROM customers WHERE code = ? AND id <> ?")
    .bind(code, exceptId ?? "")
    .first<{ id: string }>();
  return Boolean(row);
}

export async function createCustomer(
  input: CustomerInput,
  actor?: Actor,
): Promise<CustomerMutation> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const requested = input.code.trim();
    const code = requested || (await nextCustomerCode(tx));
    if (await codeIsTaken(tx, code)) {
      throw new TxAbort<CustomerMutation>({
        ok: false,
        error: `کد «${code}» برای مشتری دیگری ثبت شده است.`,
        status: 409,
      });
    }

    try {
      await tx
        .prepare(
          `INSERT INTO customers
             (id, code, kind, name, phone, phone2, card_number, address, address2, note,
              national_id, registration_number, economic_code, postal_code,
              created_by, created_by_name, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          code,
          input.kind,
          input.name,
          input.phone,
          input.phone2,
          input.cardNumber,
          input.address,
          input.address2,
          input.note,
          input.nationalId,
          input.registrationNumber,
          input.economicCode,
          input.postalCode,
          actor?.id ?? "",
          actor?.name ?? "",
          now,
          now,
        )
        .run();
    } catch (error) {
      // A concurrent insert took this code first; the UNIQUE index decides.
      const errno = (error as { errno?: number })?.errno;
      if (errno === 1062) {
        throw new TxAbort<CustomerMutation>({
          ok: false,
          error: `کد «${code}» برای مشتری دیگری ثبت شده است.`,
          status: 409,
        });
      }
      throw error;
    }

    const created = await getCustomerOn(tx, id);
    if (!created) {
      throw new TxAbort<CustomerMutation>({
        ok: false,
        error: "مشتری ساخته شد اما بازیابی نشد.",
        status: 500,
      });
    }
    return { ok: true, customer: created } satisfies CustomerMutation;
  });
}

export async function updateCustomer(
  id: string,
  input: CustomerInput,
): Promise<CustomerMutation> {
  const db = await getDb();
  const existing = await getCustomer(id);
  if (!existing) return { ok: false, error: "مشتری پیدا نشد.", status: 404 };

  const code = input.code.trim() || existing.code || (await nextCustomerCode(db));
  if (code !== existing.code && (await codeIsTaken(db, code, id))) {
    return {
      ok: false,
      error: `کد «${code}» برای مشتری دیگری ثبت شده است.`,
      status: 409,
    };
  }

  await db
    .prepare(
      `UPDATE customers SET code = ?, kind = ?, name = ?, phone = ?, phone2 = ?,
              card_number = ?, address = ?, address2 = ?, note = ?, national_id = ?,
              registration_number = ?, economic_code = ?, postal_code = ?,
              updated_at = ?
        WHERE id = ?`,
    )
    .bind(
      code,
      input.kind,
      input.name,
      input.phone,
      input.phone2,
      input.cardNumber,
      input.address,
      input.address2,
      input.note,
      input.nationalId,
      input.registrationNumber,
      input.economicCode,
      input.postalCode,
      new Date().toISOString(),
      id,
    )
    .run();

  const updated = await getCustomer(id);
  if (!updated) return { ok: false, error: "ویرایش مشتری ناموفق بود.", status: 500 };
  return { ok: true, customer: updated };
}

export type CustomerDeletion =
  | { ok: true }
  | { ok: false; error: string; status: number };

/**
 * Hides a customer from new invoices and the customer list. The row is never
 * dropped, so old invoices, payments and balances stay intact.
 */
export async function deleteCustomer(id: string): Promise<CustomerDeletion> {
  const db = await getDb();
  const customer = await getCustomer(id);
  if (!customer) return { ok: false, error: "مشتری پیدا نشد.", status: 404 };

  await db
    .prepare("UPDATE customers SET is_deleted = 1, updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
  return { ok: true };
}

/** Brings a hidden customer back to the list. */
export async function restoreCustomer(id: string): Promise<CustomerMutation> {
  const db = await getDb();
  const customer = await getCustomer(id);
  if (!customer) return { ok: false, error: "مشتری پیدا نشد.", status: 404 };

  await db
    .prepare("UPDATE customers SET is_deleted = 0, updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();

  const restored = await getCustomer(id);
  if (!restored) return { ok: false, error: "بازگردانی مشتری ناموفق بود.", status: 500 };
  return { ok: true, customer: restored };
}
