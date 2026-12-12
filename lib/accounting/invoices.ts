import { getDb } from "@/lib/db";
import type { Actor } from "../permissions";
import { getCustomer } from "./customers";
import { createPayment, recalcInvoiceStatus } from "./payments";
import type { Invoice, InvoiceInput, InvoiceItem, InvoiceStatus, Payment } from "./types";
import { listPayments } from "./payments";

interface InvoiceRow {
  id: string;
  number: number;
  customer_id: string | null;
  customer_name: string;
  customer_code: string;
  customer_phone: string;
  issue_date: string;
  note: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  previous_balance: number;
  carry_previous: number;
  paid: number;
  status: InvoiceStatus;
  created_by_name: string;
  created_at: string;
  updated_at: string;
  customer_kind: string | null;
  customer_phone2: string | null;
  customer_address: string | null;
  order_number: number | null;
  order_note: string | null;
  order_title: string | null;
  order_cake_text: string | null;
  order_delivery_date: string | null;
  order_delivery_time: string | null;
  recipient_name: string | null;
  recipient_phone: string | null;
}

interface InvoiceItemRow {
  id: string;
  invoice_id: string;
  product_id: string | null;
  title: string;
  unit: string;
  quantity: number;
  unit_price: number;
  discount: number;
  line_total: number;
  sort_order: number;
}

const SELECT_INVOICES = `
  SELECT i.*,
         c.kind AS customer_kind, c.phone2 AS customer_phone2, c.address AS customer_address,
         o.number AS order_number, o.note AS order_note, o.title AS order_title,
         o.cake_text AS order_cake_text, o.delivery_date AS order_delivery_date,
         o.delivery_time AS order_delivery_time, o.recipient_name AS recipient_name,
         o.recipient_phone AS recipient_phone,
         COALESCE((
           SELECT SUM(p.amount) FROM payments p
            WHERE p.invoice_id = i.id AND p.direction = 'in'
         ), 0)
         + COALESCE((
           SELECT SUM(a.amount) FROM payment_allocations a
            WHERE a.invoice_id = i.id
         ), 0) AS paid
    FROM invoices i
    LEFT JOIN customers c ON c.id = i.customer_id
    LEFT JOIN orders o ON o.invoice_id = i.id`;

function mapItem(row: InvoiceItemRow): InvoiceItem {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    productId: row.product_id,
    title: row.title,
    unit: row.unit,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    discount: Number(row.discount),
    lineTotal: Number(row.line_total),
    sortOrder: Number(row.sort_order),
  };
}

function mapInvoice(row: InvoiceRow, items: InvoiceItem[] = [], payments: Payment[] = []): Invoice {
  const total = Number(row.total);
  const paid = Number(row.paid ?? 0);
  return {
    id: row.id,
    number: Number(row.number),
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerCode: row.customer_code ?? "",
    customerPhone: row.customer_phone,
    issueDate: row.issue_date,
    note: row.note,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    tax: Number(row.tax ?? 0),
    total,
    previousBalance: Number(row.previous_balance ?? 0),
    carryPrevious: Number(row.carry_previous ?? 0) === 1,
    paid,
    balance: Math.max(0, total - paid),
    status: row.status,
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    payments,
    customerKind: row.customer_kind ?? "",
    customerPhone2: row.customer_phone2 ?? "",
    customerAddress: row.customer_address ?? "",
    orderNumber: row.order_number === null || row.order_number === undefined ? null : Number(row.order_number),
    orderNote: row.order_note ?? "",
    orderTitle: row.order_title ?? "",
    orderCakeText: row.order_cake_text ?? "",
    orderDeliveryDate: row.order_delivery_date ?? "",
    orderDeliveryTime: row.order_delivery_time ?? "",
    recipientName: row.recipient_name ?? "",
    recipientPhone: row.recipient_phone ?? "",
  };
}

export interface InvoiceFilters {
  q?: string;
  status?: InvoiceStatus | "all" | "open";
  from?: string;
  to?: string;
  customerId?: string;
  limit?: number;
}

export async function listInvoices(filters: InvoiceFilters = {}): Promise<Invoice[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.q) {
    where.push(
      "(i.customer_name LIKE ? OR i.customer_code LIKE ? OR i.note LIKE ? OR CAST(i.number AS TEXT) LIKE ?)",
    );
    const like = `%${filters.q.trim()}%`;
    params.push(like, like, like, like);
  }
  if (filters.status && filters.status !== "all") {
    if (filters.status === "open") {
      where.push("i.status IN ('issued', 'debt')");
    } else {
      where.push("i.status = ?");
      params.push(filters.status);
    }
  }
  if (filters.from) {
    where.push("i.issue_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("i.issue_date <= ?");
    params.push(filters.to);
  }
  if (filters.customerId) {
    where.push("i.customer_id = ?");
    params.push(filters.customerId);
  }

  let sql = SELECT_INVOICES;
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY i.issue_date DESC, i.number DESC";

  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(filters.limit);
  }

  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<InvoiceRow>();
  const invoices = results.map((row) => mapInvoice(row));
  if (invoices.length === 0) return invoices;
  // The list must carry its lines and its payments, or an export would show
  // empty item and cheque columns. Load both in two bulk queries.
  const placeholders = invoices.map(() => "?").join(", ");
  const { results: itemRows } = await db
    .prepare(
      `SELECT * FROM invoice_items WHERE invoice_id IN (${placeholders}) ORDER BY invoice_id, sort_order ASC`,
    )
    .bind(...invoices.map((invoice) => invoice.id))
    .all<InvoiceItemRow>();
  const itemsByInvoice = new Map<string, InvoiceItem[]>();
  for (const itemRow of itemRows) {
    const list = itemsByInvoice.get(itemRow.invoice_id) ?? [];
    list.push(mapItem(itemRow));
    itemsByInvoice.set(itemRow.invoice_id, list);
  }
  const allPayments = await listPayments({ direction: "in" });
  const paymentsByInvoice = new Map<string, Payment[]>();
  for (const payment of allPayments) {
    const targets = new Set<string>([
      ...(payment.invoiceId ? [payment.invoiceId] : []),
      ...payment.allocations.map((allocation) => allocation.invoiceId),
    ]);
    for (const targetId of targets) {
      const list = paymentsByInvoice.get(targetId) ?? [];
      list.push(payment);
      paymentsByInvoice.set(targetId, list);
    }
  }
  return invoices.map((invoice) => ({
    ...invoice,
    items: itemsByInvoice.get(invoice.id) ?? [],
    payments: paymentsByInvoice.get(invoice.id) ?? [],
  }));
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_INVOICES} WHERE i.id = ?`)
    .bind(id)
    .first<InvoiceRow>();
  if (!row) return null;

  const { results } = await db
    .prepare("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order ASC")
    .bind(id)
    .all<InvoiceItemRow>();

  // Only the part that settles this invoice.
  const linked = (await listPayments({ direction: "in", invoiceId: id })).map((payment) => {
    const share = payment.allocations.find((allocation) => allocation.invoiceId === id)?.amount;
    return share === undefined ? payment : { ...payment, amount: share };
  });
  return mapInvoice(row, results.map(mapItem), linked);
}

async function nextNumber(table: "invoices" | "orders"): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare(`SELECT COALESCE(MAX(number), 0) + 1 AS next FROM ${table}`)
    .first<{ next: number }>();
  return Number(row?.next ?? 1);
}

/** Subtotal, invoice discount, 10 percent tax and total, in whole Toman. */
export function priceInvoice(input: InvoiceInput): {
  subtotal: number;
  tax: number;
  total: number;
  lines: { lineTotal: number }[];
} {
  const lines = input.items.map((item) => ({
    lineTotal: Math.max(
      0,
      Math.round(item.quantity * item.unitPrice) - Math.round(item.discount),
    ),
  }));
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const taxable = Math.max(0, subtotal - Math.round(input.discount));
  const tax = input.withTax ? Math.round(taxable * 0.1) : 0;
  const total = taxable + tax;
  return { subtotal, tax, total, lines };
}

function itemStatements(
  db: Awaited<ReturnType<typeof getDb>>,
  invoiceId: string,
  input: InvoiceInput,
) {
  const { lines } = priceInvoice(input);
  return input.items.map((item, index) =>
    db
      .prepare(
        `INSERT INTO invoice_items
           (id, invoice_id, product_id, title, unit, quantity, unit_price, discount,
            line_total, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        invoiceId,
        item.productId ?? null,
        item.title,
        item.unit,
        item.quantity,
        item.unitPrice,
        item.discount,
        lines[index].lineTotal,
        index,
      ),
  );
}

export type InvoiceMutation =
  | { ok: true; invoice: Invoice }
  | { ok: false; error: string; status: number };

export async function createInvoice(
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const number = await nextNumber("invoices");
  const { subtotal, tax, total } = priceInvoice(input);
  const now = new Date().toISOString();
  const status: InvoiceStatus = input.status === "draft" ? "draft" : "issued";

  // A fixed customer is the source of truth: name, code and phone come from
  // the customer file, not from what the browser sent.
  const customer = input.customerId ? await getCustomer(input.customerId) : null;
  const customerName = customer?.name ?? input.customerName;
  const customerPhone = customer?.phone ?? input.customerPhone;
  const customerCode = customer?.code ?? "";
  // Snapshot of what the customer already owed (or had in credit) before
  // this invoice, so the paper copy keeps the same number forever.
  const previousBalance = customer?.balance ?? 0;
  // When the owner adds the old balance to this invoice, the first payment may
  // cover both; the older invoices are closed by the payment allocations.
  const carryPrevious = input.carryPrevious && previousBalance > 0;
  const payable = carryPrevious ? total + previousBalance : total;

  await db.batch([
    db
      .prepare(
        `INSERT INTO invoices
           (id, number, customer_id, customer_name, customer_code, customer_phone,
            issue_date, note, subtotal, discount, tax, total, previous_balance,
            carry_previous, status, created_by, created_by_name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        number,
        input.customerId,
        customerName,
        customerCode,
        customerPhone,
        input.issueDate,
        input.note,
        subtotal,
        input.discount,
        tax,
        total,
        previousBalance,
        carryPrevious ? 1 : 0,
        status,
        actor?.id ?? "",
        actor?.name ?? "",
        now,
        now,
      ),
    ...itemStatements(db, id, input),
  ]);

  if (input.paid > 0 && status === "issued") {
    const payment = await createPayment({
      direction: "in",
      amount: Math.min(input.paid, payable),
      method: input.method,
      ...input.cheque,
      ...input.transfer,
      paidAt: input.issueDate,
      invoiceId: id,
      customerId: input.customerId,
      title: `پرداخت اولیه فاکتور ${number}`,
      note: "",
    }, actor);
    if (!payment.ok) {
      await db.prepare("DELETE FROM invoices WHERE id = ?").bind(id).run();
      return { ok: false, error: payment.error, status: payment.status };
    }
  }

  const created = await getInvoice(id);
  if (!created) return { ok: false, error: "ثبت فاکتور ناموفق بود.", status: 500 };
  return { ok: true, invoice: created };
}

/** Only a draft can be rewritten; a final invoice is corrected by canceling it. */
export async function updateDraftInvoice(
  id: string,
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  const db = await getDb();
  const existing = await getInvoice(id);
  if (!existing) return { ok: false, error: "فاکتور پیدا نشد.", status: 404 };
  if (existing.status !== "draft") {
    return {
      ok: false,
      error: "فاکتور قطعی‌شده ویرایش نمی‌شود؛ آن را لغو کنید و فاکتور تازه بزنید.",
      status: 409,
    };
  }

  const { subtotal, tax, total } = priceInvoice(input);
  const now = new Date().toISOString();
  const customer = input.customerId ? await getCustomer(input.customerId) : null;

  await db.batch([
    db
      .prepare(
        `UPDATE invoices SET customer_id = ?, customer_name = ?, customer_code = ?,
           customer_phone = ?, issue_date = ?, note = ?, subtotal = ?, discount = ?,
           tax = ?, total = ?, previous_balance = ?, carry_previous = ?, status = ?,
           updated_at = ?
         WHERE id = ?`
      )
      .bind(
        input.customerId,
        customer?.name ?? input.customerName,
        customer?.code ?? "",
        customer?.phone ?? input.customerPhone,
        input.issueDate,
        input.note,
        subtotal,
        input.discount,
        tax,
        total,
        customer?.balance ?? 0,
        input.carryPrevious && (customer?.balance ?? 0) > 0 ? 1 : 0,
        input.status === "draft" ? "draft" : "issued",
        now,
        id,
      ),
    db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").bind(id),
    ...itemStatements(db, id, input),
  ]);

  if (input.status === "issued" && input.paid > 0) {
    const payment = await createPayment({
      direction: "in",
      amount: Math.min(input.paid, total),
      method: input.method,
      ...input.cheque,
      ...input.transfer,
      paidAt: input.issueDate,
      invoiceId: id,
      customerId: input.customerId,
      title: `پرداخت فاکتور ${existing.number}`,
      note: "",
    }, actor);
    if (!payment.ok) return { ok: false, error: payment.error, status: payment.status };
  } else {
    await recalcInvoiceStatus(id);
  }

  const updated = await getInvoice(id);
  if (!updated) return { ok: false, error: "ویرایش فاکتور ناموفق بود.", status: 500 };
  return { ok: true, invoice: updated };
}

export async function cancelInvoice(id: string): Promise<Invoice | null> {
  const db = await getDb();
  const existing = await getInvoice(id);
  if (!existing) return null;
  if (existing.status === "settled" && existing.paid > 0) {
    // Keep the money record; only block silent deletion.
  }

  await db
    .prepare("UPDATE invoices SET status = 'canceled', updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();

  return getInvoice(id);
}

export async function deleteInvoice(id: string): Promise<boolean> {
  const db = await getDb();
  const existing = await getInvoice(id);
  if (!existing) return false;
  if (existing.status !== "draft" && existing.paid > 0) return false;

  await db.batch([
    db.prepare("DELETE FROM payment_allocations WHERE invoice_id = ?").bind(id),
    db.prepare("DELETE FROM payments WHERE invoice_id = ?").bind(id),
    db.prepare("DELETE FROM invoices WHERE id = ?").bind(id),
  ]);
  return true;
}
