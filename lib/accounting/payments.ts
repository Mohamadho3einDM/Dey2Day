import { getDb } from "@/lib/db";
import type { Actor } from "../permissions";
import type { Payment, PaymentAllocation, PaymentInput } from "./types";

interface PaymentRow {
  id: string;
  direction: "in" | "out";
  amount: number;
  method: "cash" | "card" | "transfer" | "cheque" | "other";
  cheque_number: string;
  cheque_bank: string;
  cheque_owner: string;
  cheque_national_id: string;
  cheque_date: string;
  transfer_card: string;
  transfer_tracking: string;
  paid_at: string;
  invoice_id: string | null;
  invoice_number: number | null;
  customer_id: string | null;
  customer_name: string | null;
  title: string;
  note: string;
  created_by_name: string;
  created_at: string;
}

const SELECT_PAYMENTS = `
  SELECT p.*, i.number AS invoice_number, c.name AS customer_name
    FROM payments p
    LEFT JOIN invoices i ON i.id = p.invoice_id
    LEFT JOIN customers c ON c.id = COALESCE(p.customer_id, i.customer_id)`;

function mapPayment(row: PaymentRow, allocations: PaymentAllocation[] = []): Payment {
  return {
    id: row.id,
    direction: row.direction,
    amount: Number(row.amount),
    method: row.method,
    chequeNumber: row.cheque_number ?? "",
    chequeBank: row.cheque_bank ?? "",
    chequeOwner: row.cheque_owner ?? "",
    chequeNationalId: row.cheque_national_id ?? "",
    chequeDate: row.cheque_date ?? "",
    transferCard: row.transfer_card ?? "",
    transferTracking: row.transfer_tracking ?? "",
    paidAt: row.paid_at,
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
    allocations,
    customerId: row.customer_id,
    customerName: row.customer_name,
    title: row.title,
    note: row.note,
    createdByName: row.created_by_name ?? "",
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
    where.push(
      "(p.invoice_id = ? OR EXISTS (SELECT 1 FROM payment_allocations a WHERE a.payment_id = p.id AND a.invoice_id = ?))",
    );
    params.push(filters.invoiceId, filters.invoiceId);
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

  const byPayment = await allocationsFor(db, results.map((row) => row.id));
  return results.map((row) => mapPayment(row, byPayment.get(row.id) ?? []));
}

interface AllocationRow {
  payment_id: string;
  invoice_id: string;
  amount: number;
  invoice_number: number | null;
}

/** Allocations of several payments, grouped by payment id. */
async function allocationsFor(
  db: Awaited<ReturnType<typeof getDb>>,
  paymentIds: string[],
): Promise<Map<string, PaymentAllocation[]>> {
  const grouped = new Map<string, PaymentAllocation[]>();
  if (paymentIds.length === 0) return grouped;

  const placeholders = paymentIds.map(() => "?").join(", ");
  const { results } = await db
    .prepare(
      `SELECT a.payment_id, a.invoice_id, a.amount, i.number AS invoice_number
         FROM payment_allocations a
         LEFT JOIN invoices i ON i.id = a.invoice_id
        WHERE a.payment_id IN (${placeholders})
        ORDER BY i.number ASC`,
    )
    .bind(...paymentIds)
    .all<AllocationRow>();

  for (const row of results) {
    const list = grouped.get(row.payment_id) ?? [];
    list.push({
      invoiceId: row.invoice_id,
      invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
      amount: Number(row.amount),
    });
    grouped.set(row.payment_id, list);
  }
  return grouped;
}

export async function getPayment(id: string): Promise<Payment | null> {
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_PAYMENTS} WHERE p.id = ?`)
    .bind(id)
    .first<PaymentRow>();
  if (!row) return null;
  const byPayment = await allocationsFor(db, [id]);
  return mapPayment(row, byPayment.get(id) ?? []);
}

/** Paid amount of one invoice: payments linked to it plus allocations. */
export async function paidForInvoice(invoiceId: string): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT COALESCE((
                SELECT SUM(amount) FROM payments
                 WHERE invoice_id = ? AND direction = 'in'
              ), 0)
            + COALESCE((
                SELECT SUM(amount) FROM payment_allocations WHERE invoice_id = ?
              ), 0) AS paid`,
    )
    .bind(invoiceId, invoiceId)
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

interface InvoiceTarget {
  id: string;
  number: number;
  total: number;
  customerId: string | null;
  status: string;
  carryPrevious: boolean;
  remaining: number;
}

interface TargetRow {
  id: string;
  number: number;
  total: number;
  status: string;
  customer_id: string | null;
  carry_previous: number;
}

/** One invoice with its open amount, read fresh from the database. */
async function loadTarget(
  db: Awaited<ReturnType<typeof getDb>>,
  id: string,
): Promise<InvoiceTarget | null> {
  const row = await db
    .prepare(
      `SELECT id, number, total, status, customer_id, carry_previous
         FROM invoices WHERE id = ?`,
    )
    .bind(id)
    .first<TargetRow>();
  if (!row) return null;

  const paid = await paidForInvoice(row.id);
  return {
    id: row.id,
    number: Number(row.number),
    total: Number(row.total),
    customerId: row.customer_id,
    status: row.status,
    carryPrevious: Number(row.carry_previous ?? 0) === 1,
    remaining: Math.max(0, Number(row.total) - paid),
  };
}

/** Older open invoices of one customer, oldest first. */
async function olderOpenTargets(
  db: Awaited<ReturnType<typeof getDb>>,
  customerId: string,
  beforeNumber: number,
): Promise<InvoiceTarget[]> {
  const { results } = await db
    .prepare(
      `SELECT id, number, total, status, customer_id, carry_previous
         FROM invoices
        WHERE customer_id = ? AND number < ? AND status IN ('issued', 'debt')
        ORDER BY number ASC`,
    )
    .bind(customerId, beforeNumber)
    .all<TargetRow>();

  const targets: InvoiceTarget[] = [];
  for (const row of results) {
    const target = await loadTarget(db, row.id);
    if (target && target.remaining > 0) targets.push(target);
  }
  return targets;
}

export async function createPayment(
  input: PaymentInput,
  actor?: Actor,
): Promise<PaymentMutation> {
  const db = await getDb();

  let customerId = input.customerId ?? null;
  let title = input.title;
  let invoiceId = input.invoiceId ?? null;
  /** Which part of this money closes which invoice. */
  const allocations: { invoiceId: string; amount: number }[] = [];
  const touched: string[] = [];

  if (input.direction === "out" && (input.invoiceId || input.invoiceIds?.length)) {
    return { ok: false, error: "پرداخت هزینه را از بخش هزینه‌ها ثبت کنید.", status: 400 };
  }

  if (input.direction === "in") {
    const requested = [...new Set(input.invoiceIds ?? [])].filter(Boolean);

    if (requested.length > 0) {
      // One amount covers several invoices of the same customer.
      const targets: InvoiceTarget[] = [];
      for (const id of requested) {
        const target = await loadTarget(db, id);
        if (!target) return { ok: false, error: "فاکتور پیدا نشد.", status: 404 };
        if (target.status === "canceled" || target.status === "draft") {
          return {
            ok: false,
            error: `فاکتور ${target.number} قابل تسویه نیست.`,
            status: 409,
          };
        }
        targets.push(target);
      }

      if (new Set(targets.map((row) => row.customerId ?? "")).size > 1) {
        return {
          ok: false,
          error: "همهٔ فاکتورها باید برای یک مشتری باشند.",
          status: 400,
        };
      }

      targets.sort((a, b) => a.number - b.number);
      const available = targets.reduce((sum, row) => sum + row.remaining, 0);
      if (available <= 0) {
        return { ok: false, error: "مانده‌ای برای تسویه نمانده است.", status: 400 };
      }
      if (input.amount > available) {
        return {
          ok: false,
          error: `مبلغ از ماندهٔ فاکتورها بیشتر است. مانده: ${available} تومان.`,
          status: 400,
        };
      }

      let left = input.amount;
      for (const target of targets) {
        if (left <= 0) break;
        const part = Math.min(left, target.remaining);
        if (part <= 0) continue;
        allocations.push({ invoiceId: target.id, amount: part });
        touched.push(target.id);
        left -= part;
      }

      customerId = customerId ?? targets[0].customerId;
      title =
        title ||
        `تسویه فاکتورهای ${allocations
          .map((row) => `#${targets.find((t) => t.id === row.invoiceId)?.number}`)
          .join("، ")}`;
      invoiceId = null;
    } else if (invoiceId) {
      const target = await loadTarget(db, invoiceId);
      if (!target) return { ok: false, error: "فاکتور پیدا نشد.", status: 404 };
      if (target.status === "canceled") {
        return { ok: false, error: "فاکتور لغو شده است و پرداخت نمی‌پذیرد.", status: 409 };
      }
      if (target.status === "draft") {
        return {
          ok: false,
          error: "این فاکتور پیش‌نویس است؛ ابتدا آن را قطعی کنید.",
          status: 409,
        };
      }

      if (input.amount > target.remaining) {
        if (!target.carryPrevious) {
          return {
            ok: false,
            error: `مبلغ از ماندهٔ فاکتور بیشتر است. مانده: ${target.remaining} تومان.`,
            status: 400,
          };
        }

        // The customer is paying the old balance together with this invoice:
        // the extra amount closes the older invoices, oldest first.
        let left = input.amount;
        if (target.remaining > 0) {
          allocations.push({ invoiceId: target.id, amount: target.remaining });
          touched.push(target.id);
          left -= target.remaining;
        }

        if (target.customerId) {
          const older = await olderOpenTargets(db, target.customerId, target.number);
          for (const invoice of older) {
            if (left <= 0) break;
            const part = Math.min(left, invoice.remaining);
            if (part <= 0) continue;
            allocations.push({ invoiceId: invoice.id, amount: part });
            touched.push(invoice.id);
            left -= part;
          }
        }

        if (left > 0) {
          return {
            ok: false,
            error: `مبلغ از ماندهٔ فاکتور و بدهی قبلی بیشتر است. جمع مانده: ${input.amount - left} تومان.`,
            status: 400,
          };
        }

        invoiceId = null;
      }

      customerId = customerId ?? target.customerId;
      title = title || `پرداخت فاکتور ${target.number}`;
    }
  }

  // A single target needs no allocation row: the payment links to it directly.
  if (!invoiceId && allocations.length === 1) {
    invoiceId = allocations[0].invoiceId;
    allocations.length = 0;
    touched.length = 0;
  }

  const id = crypto.randomUUID();
  const statement = db
    .prepare(
      `INSERT INTO payments
         (id, direction, amount, method, cheque_number, cheque_bank, cheque_owner,
          cheque_national_id, cheque_date, transfer_card, transfer_tracking, paid_at,
          invoice_id, customer_id, title, note, created_by, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      input.chequeDate ?? "",
      input.transferCard ?? "",
      input.transferTracking ?? "",
      input.paidAt,
      invoiceId,
      customerId,
      title || (input.direction === "in" ? "دریافت وجه" : "پرداخت به مشتری"),
      input.note,
      actor?.id ?? "",
      actor?.name ?? "",
      new Date().toISOString(),
    );

  const now = new Date().toISOString();
  await db.batch([
    statement,
    ...allocations.map((row) =>
      db
        .prepare(
          `INSERT INTO payment_allocations (id, payment_id, invoice_id, amount, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), id, row.invoiceId, row.amount, now),
    ),
  ]);

  const affected = new Set<string>(touched);
  if (invoiceId) affected.add(invoiceId);
  for (const targetId of affected) await recalcInvoiceStatus(targetId);

  const payment = await getPayment(id);
  if (!payment) return { ok: false, error: "ثبت پرداخت ناموفق بود.", status: 500 };
  return { ok: true, payment };
}

export async function deletePayment(id: string): Promise<boolean> {
  const db = await getDb();
  const payment = await getPayment(id);
  if (!payment) return false;

  await db.batch([
    db.prepare("DELETE FROM payment_allocations WHERE payment_id = ?").bind(id),
    db.prepare("DELETE FROM payments WHERE id = ?").bind(id),
  ]);

  const affected = new Set<string>([
    ...(payment.invoiceId ? [payment.invoiceId] : []),
    ...payment.allocations.map((row) => row.invoiceId),
  ]);
  for (const targetId of affected) await recalcInvoiceStatus(targetId);
  return true;
}
