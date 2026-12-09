import { getDb } from "@/lib/db";
import type { Customer, CustomerInput } from "./types";

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  address: string;
  note: string;
  created_at: string;
  updated_at: string;
  billed: number;
  paid: number;
  invoice_count: number;
}

const SELECT_CUSTOMERS = `
  SELECT c.*,
         COALESCE((
           SELECT SUM(i.total) FROM invoices i
            WHERE i.customer_id = c.id AND i.status IN ('issued', 'debt', 'settled')
         ), 0) AS billed,
         COALESCE((
           SELECT SUM(p.amount) FROM payments p
            WHERE p.customer_id = c.id AND p.direction = 'in'
         ), 0) AS paid,
         (
           SELECT COUNT(*) FROM invoices i WHERE i.customer_id = c.id
         ) AS invoice_count
    FROM customers c`;

function mapCustomer(row: CustomerRow): Customer {
  const billed = Number(row.billed ?? 0);
  const paid = Number(row.paid ?? 0);
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    balance: billed - paid,
    invoiceCount: Number(row.invoice_count ?? 0),
  };
}

export async function listCustomers(q?: string): Promise<Customer[]> {
  const db = await getDb();
  const search = q?.trim();
  const sql = search
    ? `${SELECT_CUSTOMERS} WHERE c.name LIKE ? OR c.phone LIKE ? ORDER BY c.name ASC`
    : `${SELECT_CUSTOMERS} ORDER BY c.name ASC`;
  const statement = db.prepare(sql);
  const { results } = await (search
    ? statement.bind(`%${search}%`, `%${search}%`)
    : statement
  ).all<CustomerRow>();
  return results.map(mapCustomer);
}

export async function getCustomer(id: string): Promise<Customer | null> {
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_CUSTOMERS} WHERE c.id = ?`)
    .bind(id)
    .first<CustomerRow>();
  return row ? mapCustomer(row) : null;
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO customers (id, name, phone, address, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, input.name, input.phone, input.address, input.note, now, now)
    .run();

  const created = await getCustomer(id);
  if (!created) throw new Error("مشتری ساخته شد اما بازیابی نشد.");
  return created;
}

export async function updateCustomer(
  id: string,
  input: CustomerInput,
): Promise<Customer | null> {
  const db = await getDb();
  const existing = await getCustomer(id);
  if (!existing) return null;

  await db
    .prepare(
      `UPDATE customers SET name = ?, phone = ?, address = ?, note = ?, updated_at = ?
        WHERE id = ?`,
    )
    .bind(input.name, input.phone, input.address, input.note, new Date().toISOString(), id)
    .run();

  return getCustomer(id);
}

export type CustomerDeletion =
  | { ok: true }
  | { ok: false; error: string; status: number };

export async function deleteCustomer(id: string): Promise<CustomerDeletion> {
  const db = await getDb();
  const customer = await getCustomer(id);
  if (!customer) return { ok: false, error: "مشتری پیدا نشد.", status: 404 };

  if (customer.invoiceCount > 0) {
    return {
      ok: false,
      error: "برای این مشتری فاکتور ثبت شده است؛ حذف ممکن نیست.",
      status: 409,
    };
  }

  await db.prepare("DELETE FROM customers WHERE id = ?").bind(id).run();
  return { ok: true };
}
