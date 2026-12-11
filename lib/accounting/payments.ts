import { getDb } from "@/lib/db";
import type { Payment, PaymentInput } from "./types";

interface PaymentRow {
  id: string;
  direction: "in" | "out";
  amount: number;
  method: "cash" | "card" | "transfer" | "cheque" | "other";
  cheque_number: string;
  cheque_bank: string;
  cheque_owner: string;
  cheque_national_id: string;
  paid_at: string;
  invoice_id: string | null;
  invoice_number: number | null;
  customer_id: string | null;
  customer_name: string | null;
  title: string;
  note: string;
  created_at: string;
}

const SELECT_PAYMENTS = `
  SELECT p.*, i.number AS invoice_number, c.name AS customer_name
    FROM payments p
    LEFT JOIN invoices i ON i.id = p.invoice_id
    LEFT JOIN customers c ON c.id = COALESCE(p.customer_id, i.customer_id)`;

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    direction: row.direction,
    amount: Number(row.amount),
    method: row.method,
    chequeNumber: row.cheque_number ?? "",
    chequeBank: row.cheque_bank ?? "",
    chequeOwner: row.cheque_owner ?? "",
    chequeNationalId: row.cheque_national_id ?? "",
    paidAt: row.paid_at,
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
    customerId: row.customer_id,
    customerName: row.customer_name,
    title: row.title,
    note: row.note,
    createdAt: row.created_at,
  };
}

export interface PaymentFilters {
  direction?: "in" | "out";
  invoiceId?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export async function listPayments(filters: PaymentFilters = {}): Promise<Payment[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.direction) {
    where.push("p.direction = ?");
    params.push(filters.direction);
  }
  if (filters.invoiceId) {
    where.push("p.invoice_id = ?");
    params.push(filters.invoiceId);
  }
  if (filters.from) {
    where.push("p.paid_at >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("p.paid_at <= ?");
    params.push(filters.to);
  }

  let sql = SELECT_PAYMENTS;
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY p.paid_at DESC, p.created_at DESC";

  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(filters.limit);
  }

  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<PaymentRow>();
  return results.map(mapPayment);
}

export async function getPayment(id: string): Promise<Payment | null> {
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_PAYMENTS} WHERE p.id = ?`)
    .bind(id)
    .first<PaymentRow>();
  return row ? mapPayment(row) : null;
}

/** Paid amount of one invoice, from its received payments. */
export async function paidForInvoice(invoiceId: string): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare(
      "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE invoice_id = ? AND direction = 'in'",
    )
    .bind(invoiceId)
    .first<{ paid: number }>();
  return Number(row?.paid ?? 0);
}

/**
 * Recomputes an invoice status from its payments:
 * no payment → issued, partial → debt, full → settled.
 * Canceled and draft invoices keep their status.
 */
export async function recalcInvoiceStatus(invoiceId: string): Promise<void> {
  const db = await getDb();
  const invoice = await db
    .prepare("SELECT total, status FROM invoices WHERE id = ?")
    .bind(invoiceId)
    .first<{ total: number; status: string }>();
  if (!invoice) return;
  if (invoice.status === "canceled" || invoice.status === "draft") return;

  const total = Number(invoice.total ?? 0);
  const paid = await paidForInvoice(invoiceId);
  const status = paid <= 0 ? "issued" : paid >= total ? "settled" : "debt";

  await db
    .prepare("UPDATE invoices SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), invoiceId)
    .run();
}

export type PaymentMutation =
  | { ok: true; payment: Payment }
  | { ok: false; error: string; status: number };

export async function createPayment(input: PaymentInput): Promise<PaymentMutation> {
  const db = await getDb();

  let customerId = input.customerId;
  let title = input.title;

  if (input.invoiceId) {
    if (input.direction === "out") {
      return { ok: false, error: "پرداخت هزینه را از بخش هزینه‌ها ثبت کنید.", status: 400 };
    }

    const invoice = await db
      .prepare(
        `SELECT id, number, total, status, customer_id, customer_name
           FROM invoices WHERE id = ?`,
      )
      .bind(input.invoiceId)
      .first<{
        id: string;
        number: number;
        total: number;
        status: string;
        customer_id: string | null;
        customer_name: string;
      }>();

    if (!invoice) return { ok: false, error: "فاکتور پیدا نشد.", status: 404 };
    if (invoice.status === "canceled") {
      return { ok: false, error: "فاکتور لغو شده است و پرداخت نمی‌پذیرد.", status: 409 };
    }
    if (invoice.status === "draft") {
      return {
        ok: false,
        error: "این فاکتور پیش‌نویس است؛ ابتدا آن را قطعی کنید.",
        status: 409,
      };
    }

    const paid = await paidForInvoice(input.invoiceId);
    const remaining = Math.max(0, Number(invoice.total ?? 0) - paid);
    if (input.amount > remaining) {
      return {
        ok: false,
        error: `مبلغ از ماندهٔ فاکتور بیشتر است. مانده: ${remaining} تومان.`,
        status: 400,
      };
    }

    customerId = customerId ?? invoice.customer_id;
    title = title || `پرداخت فاکتور ${invoice.number}`;
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO payments
         (id, direction, amount, method, cheque_number, cheque_bank, cheque_owner,
          cheque_national_id, paid_at, invoice_id, customer_id, title, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.direction,
      input.amount,
      input.method,
      input.chequeNumber ?? "",
      input.chequeBank ?? "",
      input.chequeOwner ?? "",
      input.chequeNationalId ?? "",
      input.paidAt,
      input.invoiceId ?? null,
      customerId ?? null,
      title || (input.direction === "in" ? "دریافت وجه" : "پرداخت"),
      input.note,
      new Date().toISOString(),
    )
    .run();

  if (input.invoiceId) await recalcInvoiceStatus(input.invoiceId);

  const payment = await getPayment(id);
  if (!payment) return { ok: false, error: "ثبت پرداخت ناموفق بود.", status: 500 };
  return { ok: true, payment };
}

export async function deletePayment(id: string): Promise<boolean> {
  const db = await getDb();
  const payment = await getPayment(id);
  if (!payment) return false;

  await db.prepare("DELETE FROM payments WHERE id = ?").bind(id).run();
  if (payment.invoiceId) await recalcInvoiceStatus(payment.invoiceId);
  return true;
}
