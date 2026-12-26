import { getDb } from "@/lib/db";
import { TxAbort, type MySqlDatabase } from "@/lib/mysql";
import type { Actor } from "../permissions";
import { escapeLike } from "../sql-safety";
import { getCustomer, getCustomerOn } from "./customers";
import { createPaymentOn, recalcInvoiceStatusOn } from "./payments";
import { removeCardTransactionOn } from "./source-cards";
import { nextSequenceNumber } from "./schema";
import type { Invoice, InvoiceInput, InvoiceItem, InvoiceStatus, Payment } from "./types";
import { listPayments } from "./payments";
import { INVOICE_NEXT_STATUSES } from "./utils";
import { applyInvoiceStockOn, restoreInvoiceStockOn } from "./warehouse";
import {
  invoiceTaxEnabled,
  normalizeInvoiceDetails,
  normalizeInvoiceType,
  parseInvoiceDetails,
  serializeInvoiceDetails,
} from "./invoice-types";

interface InvoiceRow {
  id: string;
  number: number;
  customer_id: string | null;
  customer_name: string;
  customer_code: string;
  customer_phone: string;
  type: string | null;
  details: string | null;
  issue_date: string;
  delivery_date: string | null;
  delivery_time: string | null;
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
  invoice_recipient_name: string | null;
  invoice_recipient_phone: string | null;
}

interface InvoiceItemRow {
  id: string;
  invoice_id: string;
  product_id: string | null;
  category: string | null;
  title: string;
  unit: string;
  quantity: number;
  layers: number | null;
  flavor: string | null;
  weight_grams: number | null;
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
         o.delivery_time AS order_delivery_time,
         COALESCE(NULLIF(i.recipient_name, ''), o.recipient_name, '') AS invoice_recipient_name,
         COALESCE(NULLIF(i.recipient_phone, ''), o.recipient_phone, '') AS invoice_recipient_phone,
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
    category: row.category ?? "",
    title: row.title,
    unit: row.unit,
    quantity: Number(row.quantity),
    layers: Number(row.layers ?? 0),
    flavor: row.flavor ?? "",
    weightGrams: Number(row.weight_grams ?? 0),
    unitPrice: Number(row.unit_price),
    discount: Number(row.discount),
    lineTotal: Number(row.line_total),
    sortOrder: Number(row.sort_order),
  };
}

function mapInvoice(row: InvoiceRow, items: InvoiceItem[] = [], payments: Payment[] = []): Invoice {
  const total = Number(row.total);
  const paid = Number(row.paid ?? 0);
  const type = normalizeInvoiceType(row.type);
  return {
    id: row.id,
    number: Number(row.number),
    type,
    details: parseInvoiceDetails(type, row.details),
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerCode: row.customer_code ?? "",
    customerPhone: row.customer_phone,
    issueDate: row.issue_date,
    deliveryDate: row.delivery_date ?? "",
    deliveryTime: row.delivery_time ?? "",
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
    recipientName: row.invoice_recipient_name ?? "",
    recipientPhone: row.invoice_recipient_phone ?? "",
  };
}

export interface InvoiceFilters {
  q?: string;
  status?: InvoiceStatus | "all" | "open" | "undelivered";
  from?: string;
  to?: string;
  /** Delivery day range, for the delivery report and the dashboard. */
  deliveryFrom?: string;
  deliveryTo?: string;
  customerId?: string;
  limit?: number;
}

export async function listInvoices(filters: InvoiceFilters = {}): Promise<Invoice[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.q) {
    where.push(
      "(i.customer_name LIKE ? ESCAPE '\' OR i.customer_code LIKE ? ESCAPE '\' OR i.note LIKE ? ESCAPE '\' OR CAST(i.number AS TEXT) LIKE ? ESCAPE '\')",
    );
    const like = `%${escapeLike(filters.q)}%`;
    params.push(like, like, like, like);
  }
  if (filters.status && filters.status !== "all") {
    if (filters.status === "open") {
      where.push("i.status IN ('registered', 'issued', 'delivered', 'debt')");
    } else if (filters.status === "undelivered") {
      where.push("i.status IN ('registered', 'issued', 'debt')");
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
  if (filters.deliveryFrom) {
    where.push("i.delivery_date <> '' AND i.delivery_date >= ?");
    params.push(filters.deliveryFrom);
  }
  if (filters.deliveryTo) {
    where.push("i.delivery_date <> '' AND i.delivery_date <= ?");
    params.push(filters.deliveryTo);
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
    params.push(Math.min(Math.floor(filters.limit), 10000));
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
  const tax = invoiceTaxEnabled(input.type, input.withTax) ? Math.round(taxable * 0.1) : 0;
  const total = taxable + tax;
  return { subtotal, tax, total, lines };
}

function itemStatements(
  db: MySqlDatabase,
  invoiceId: string,
  input: InvoiceInput,
) {
  const { lines } = priceInvoice(input);
  return input.items.map((item, index) =>
    db
      .prepare(
        `INSERT INTO invoice_items
           (id, invoice_id, product_id, category, title, unit, quantity, layers, flavor,
            weight_grams, unit_price, discount, line_total, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        invoiceId,
        item.productId ?? null,
        item.category ?? "",
        item.title,
        item.unit,
        item.quantity,
        item.layers ?? 0,
        item.flavor ?? "",
        item.weightGrams ?? 0,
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

/** Transactional form of `createInvoice`; joins the caller's transaction. */
export async function createInvoiceOn(
  db: MySqlDatabase,
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  return db.withTransaction((tx) => createInvoiceTx(tx, input, actor));
}

/**
 * Creates an invoice (and its first payment, when one is given) in one
 * transaction: either the invoice, its lines and its payment all exist, or
 * none of them does. The number comes from the sequence table, so two
 * requests can never take the same one.
 */
export async function createInvoice(
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  const db = await getDb();
  return db.withTransaction((tx) => createInvoiceTx(tx, input, actor));
}

async function createInvoiceTx(
  tx: MySqlDatabase,
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const type = normalizeInvoiceType(input.type);
  const details = normalizeInvoiceDetails(type, input.details);
  const { subtotal, tax, total } = priceInvoice({ ...input, type });
  const status: InvoiceStatus =
    input.status === "draft" ? "draft" : input.status === "registered" ? "registered" : "issued";

  const number = await nextSequenceNumber(tx, "invoices");

    // A fixed customer is the source of truth: name, code and phone come from
    // the customer file, not from what the browser sent.
    const customer = input.customerId ? await getCustomerOn(tx, input.customerId) : null;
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

    await tx.batch([
      tx
        .prepare(
          `INSERT INTO invoices
             (id, number, customer_id, customer_name, customer_code, customer_phone,
              type, details,
              issue_date, delivery_date, delivery_time, recipient_name, recipient_phone,
              note, subtotal, discount, tax, total,
              previous_balance, carry_previous, status, created_by, created_by_name,
              created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id,
          number,
          input.customerId,
          customerName,
          customerCode,
          customerPhone,
          type,
          serializeInvoiceDetails(details),
          input.issueDate,
          input.deliveryDate ?? "",
          input.deliveryTime ?? "",
          input.recipientName ?? "",
          input.recipientPhone ?? "",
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
      ...itemStatements(tx, id, input),
    ]);

    // A registered or issued invoice takes its linked warehouse items out of
    // stock, unless the order already took them (skipStock).
    if (status !== "draft" && !input.skipStock) {
      await applyInvoiceStockOn(
        tx,
        {
          invoiceId: id,
          invoiceNumber: number,
          issueDate: input.issueDate,
          items: input.items,
        },
        actor,
      );
    }

    if (input.paid > 0 && status !== "draft") {
      const payment = await createPaymentOn(tx, {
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
        sourceCardId: input.sourceCardId ?? "",
      }, actor);
      if (!payment.ok) throw new TxAbort(payment);
    }

    const row = await tx
      .prepare(`${SELECT_INVOICES} WHERE i.id = ?`)
      .bind(id)
      .first<InvoiceRow>();
    if (!row) {
      throw new TxAbort<InvoiceMutation>({
        ok: false,
        error: "ثبت فاکتور ناموفق بود.",
        status: 500,
      });
    }
    const { results } = await tx
      .prepare("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order ASC")
      .bind(id)
      .all<InvoiceItemRow>();
    const linked = (await listPaymentsOn(tx, id)).map((payment) => {
      const share = payment.allocations.find((allocation) => allocation.invoiceId === id)?.amount;
      return share === undefined ? payment : { ...payment, amount: share };
    });
    return { ok: true, invoice: mapInvoice(row, results.map(mapItem), linked) } satisfies InvoiceMutation;
}

/** Payments linked to one invoice, through this handle. */
async function listPaymentsOn(tx: MySqlDatabase, invoiceId: string): Promise<Payment[]> {
  const { results: rows } = await tx
    .prepare(
      `SELECT p.id, p.direction, p.amount, p.method, p.cheque_number, p.cheque_bank,
              p.cheque_owner, p.cheque_national_id, p.cheque_date, p.transfer_card,
              p.transfer_tracking, p.destination_card, p.destination_phone,
              p.paid_at, p.source_card_id, p.source_card_name,
              p.invoice_id, i.number AS invoice_number,
              p.customer_id, c.name AS customer_name, p.title, p.note,
              p.created_by_name, p.created_at
         FROM payments p
         LEFT JOIN invoices i ON i.id = p.invoice_id
         LEFT JOIN customers c ON c.id = COALESCE(p.customer_id, i.customer_id)
        WHERE p.direction = 'in'
          AND (p.invoice_id = ?
               OR EXISTS (SELECT 1 FROM payment_allocations a
                           WHERE a.payment_id = p.id AND a.invoice_id = ?))
        ORDER BY p.paid_at DESC, p.created_at DESC`,
    )
    .bind(invoiceId, invoiceId)
    .all<{
      id: string; direction: "in" | "out"; amount: number;
      method: Payment["method"]; cheque_number: string; cheque_bank: string;
      cheque_owner: string; cheque_national_id: string; cheque_date: string;
      transfer_card: string; transfer_tracking: string; paid_at: string;
      destination_card: string; destination_phone: string;
      source_card_id: string | null; source_card_name: string;
      invoice_id: string | null; invoice_number: number | null;
      customer_id: string | null; customer_name: string | null;
      title: string; note: string; created_by_name: string; created_at: string;
    }>();
  const payments: Payment[] = rows.map((row) => ({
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
    destinationCard: row.destination_card ?? "",
    destinationPhone: row.destination_phone ?? "",
    paidAt: row.paid_at,
    sourceCardId: row.source_card_id ?? "",
    sourceCardName: row.source_card_name ?? "",
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
    allocations: [],
    customerId: row.customer_id,
    customerName: row.customer_name,
    title: row.title,
    note: row.note,
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
  }));
  if (payments.length === 0) return payments;
  const placeholders = payments.map(() => "?").join(", ");
  const { results: allocations } = await tx
    .prepare(
      `SELECT a.payment_id, a.invoice_id, a.amount, i.number AS invoice_number
         FROM payment_allocations a
         LEFT JOIN invoices i ON i.id = a.invoice_id
        WHERE a.payment_id IN (${placeholders})`,
    )
    .bind(...payments.map((payment) => payment.id))
    .all<{ payment_id: string; invoice_id: string; amount: number; invoice_number: number | null }>();
  for (const payment of payments) {
    payment.allocations = allocations
      .filter((row) => row.payment_id === payment.id)
      .map((row) => ({
        invoiceId: row.invoice_id,
        invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
        amount: Number(row.amount),
      }));
  }
  return payments;
}

/** Only a draft can be rewritten; a final invoice is corrected by canceling it. */
export async function updateDraftInvoice(
  id: string,
  input: InvoiceInput,
  actor?: Actor,
): Promise<InvoiceMutation> {
  const db = await getDb();
  const type = normalizeInvoiceType(input.type);
  const details = normalizeInvoiceDetails(type, input.details);
  const { subtotal, tax, total } = priceInvoice({ ...input, type });
  const nextStatus: InvoiceStatus =
    input.status === "draft" ? "draft" : input.status === "registered" ? "registered" : "issued";
  const now = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    // Lock the row first: two open edits cannot both rewrite the draft.
    const locked = await tx
      .prepare("SELECT number, status FROM invoices WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ number: number; status: string }>();
    if (!locked) {
      throw new TxAbort<InvoiceMutation>({ ok: false, error: "فاکتور پیدا نشد.", status: 404 });
    }
    if (locked.status !== "draft") {
      throw new TxAbort<InvoiceMutation>({
        ok: false,
        error: "فاکتور قطعی‌شده ویرایش نمی‌شود؛ آن را لغو کنید و فاکتور تازه بزنید.",
        status: 409,
      });
    }

    const customer = input.customerId ? await getCustomerOn(tx, input.customerId) : null;

    await tx.batch([
      tx
        .prepare(
          `UPDATE invoices SET customer_id = ?, customer_name = ?, customer_code = ?,
             customer_phone = ?, type = ?, details = ?, issue_date = ?,
             delivery_date = ?, delivery_time = ?, recipient_name = ?, recipient_phone = ?,
             note = ?, subtotal = ?, discount = ?, tax = ?, total = ?, previous_balance = ?,
             carry_previous = ?, status = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(
          input.customerId,
          customer?.name ?? input.customerName,
          customer?.code ?? "",
          customer?.phone ?? input.customerPhone,
          type,
          serializeInvoiceDetails(details),
          input.issueDate,
          input.deliveryDate ?? "",
          input.deliveryTime ?? "",
          input.recipientName ?? "",
          input.recipientPhone ?? "",
          input.note,
          subtotal,
          input.discount,
          tax,
          total,
          customer?.balance ?? 0,
          input.carryPrevious && (customer?.balance ?? 0) > 0 ? 1 : 0,
          nextStatus,
          now,
          id,
        ),
      tx.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").bind(id),
      ...itemStatements(tx, id, input),
    ]);

    // A draft never touched stock; when it is registered or issued, stock goes out now.
    if (nextStatus !== "draft" && !input.skipStock) {
      await applyInvoiceStockOn(
        tx,
        {
          invoiceId: id,
          invoiceNumber: locked.number,
          issueDate: input.issueDate,
          items: input.items,
        },
        actor,
      );
    }

    if (nextStatus !== "draft" && input.paid > 0) {
      const payment = await createPaymentOn(tx, {
        direction: "in",
        amount: Math.min(input.paid, total),
        method: input.method,
        ...input.cheque,
        ...input.transfer,
        paidAt: input.issueDate,
        invoiceId: id,
        customerId: input.customerId,
        title: `پرداخت فاکتور ${locked.number}`,
        note: "",
        sourceCardId: input.sourceCardId ?? "",
      }, actor);
      if (!payment.ok) throw new TxAbort(payment);
    } else {
      await recalcInvoiceStatusOn(tx, id);
    }

    const row = await tx
      .prepare(`${SELECT_INVOICES} WHERE i.id = ?`)
      .bind(id)
      .first<InvoiceRow>();
    if (!row) {
      throw new TxAbort<InvoiceMutation>({
        ok: false,
        error: "ویرایش فاکتور ناموفق بود.",
        status: 500,
      });
    }
    const { results } = await tx
      .prepare("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order ASC")
      .bind(id)
      .all<InvoiceItemRow>();
    const linked = (await listPaymentsOn(tx, id)).map((payment) => {
      const share = payment.allocations.find((allocation) => allocation.invoiceId === id)?.amount;
      return share === undefined ? payment : { ...payment, amount: share };
    });
    return { ok: true, invoice: mapInvoice(row, results.map(mapItem), linked) } satisfies InvoiceMutation;
  });
}

export async function cancelInvoice(id: string, actor?: Actor): Promise<Invoice | null> {
  const db = await getDb();
  const existing = await getInvoice(id);
  if (!existing) return null;

  await db.withTransaction(async (tx) => {
    await tx
      .prepare("UPDATE invoices SET status = 'canceled', updated_at = ? WHERE id = ?")
      .bind(new Date().toISOString(), id)
      .run();
    // Canceling puts the items of this invoice back into stock (once).
    await restoreInvoiceStockOn(
      tx,
      { invoiceId: id, label: `لغو فاکتور شماره ${existing.number}` },
      actor,
    );
  });

  return getInvoice(id);
}

export type InvoiceStatusChange =
  | { ok: true; invoice: Invoice }
  | { ok: false; error: string; status: number };

/**
 * Moves an invoice along its lifecycle: draft → registered → issued →
 * delivered. The first move out of draft takes the items out of stock, in
 * the same transaction as the status change. Payments may later move the
 * invoice to «دارای بدهی» or «تسویه‌شده».
 */
export async function updateInvoiceStatus(
  id: string,
  status: InvoiceStatus,
  actor?: Actor,
): Promise<InvoiceStatusChange> {
  const db = await getDb();
  const result = await db.withTransaction(async (tx) => {
    const row = await tx
      .prepare("SELECT id, number, status, issue_date FROM invoices WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string; number: number; status: InvoiceStatus; issue_date: string }>();
    if (!row) {
      return { ok: false, error: "فاکتور پیدا نشد.", status: 404 } as const;
    }

    const allowed = INVOICE_NEXT_STATUSES[row.status] ?? [];
    if (!allowed.includes(status)) {
      return { ok: false, error: "این تغییر وضعیت برای فاکتور مجاز نیست.", status: 409 } as const;
    }

    if (row.status === "draft") {
      const { results: itemRows } = await tx
        .prepare(
          "SELECT product_id, title, unit, quantity FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order ASC",
        )
        .bind(id)
        .all<{ product_id: string | null; title: string; unit: string; quantity: number }>();
      await applyInvoiceStockOn(
        tx,
        {
          invoiceId: id,
          invoiceNumber: Number(row.number),
          issueDate: row.issue_date,
          items: itemRows.map((item) => ({
            productId: item.product_id,
            title: item.title,
            unit: item.unit || "عدد",
            quantity: Number(item.quantity),
          })),
        },
        actor,
      );
    }

    await tx
      .prepare("UPDATE invoices SET status = ?, updated_at = ? WHERE id = ?")
      .bind(status, new Date().toISOString(), id)
      .run();
    return { ok: true } as const;
  });

  if (!result.ok) return result;
  const invoice = await getInvoice(id);
  if (!invoice) return { ok: false, error: "فاکتور پیدا نشد.", status: 404 };
  return { ok: true, invoice };
}

export async function deleteInvoice(id: string, actor?: Actor): Promise<boolean> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const locked = await tx
      .prepare("SELECT id, number, status FROM invoices WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string; number: number; status: string }>();
    if (!locked) return false;

    const { first: paidRow } = { first: await tx
      .prepare(
        `SELECT COALESCE((SELECT SUM(amount) FROM payments WHERE invoice_id = ? AND direction = 'in'), 0)
              + COALESCE((SELECT SUM(amount) FROM payment_allocations WHERE invoice_id = ?), 0) AS paid`,
      )
      .bind(id, id)
      .first<{ paid: number }>() };
    if (locked.status !== "draft" && Number(paidRow?.paid ?? 0) > 0) return false;

    const { results: linkedPayments } = await tx
      .prepare("SELECT source_card_id, id AS payment_id FROM payments WHERE invoice_id = ?")
      .bind(id)
      .all<{ source_card_id: string | null; payment_id: string }>();
    for (const linked of linkedPayments) {
      if (linked.source_card_id) {
        await removeCardTransactionOn(tx, linked.source_card_id, linked.payment_id, "payment");
      }
    }
    // A deleted final invoice puts its items back into stock before it goes.
    if (locked.status !== "draft" && locked.status !== "canceled") {
      await restoreInvoiceStockOn(
        tx,
        { invoiceId: id, label: `حذف فاکتور شماره ${locked.number}` },
        actor,
      );
    }
    await tx.batch([
      tx.prepare("DELETE FROM payment_allocations WHERE invoice_id = ?").bind(id),
      tx.prepare("DELETE FROM payments WHERE invoice_id = ?").bind(id),
      tx.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").bind(id),
      tx.prepare("DELETE FROM invoices WHERE id = ?").bind(id),
    ]);
    return true;
  });
}
