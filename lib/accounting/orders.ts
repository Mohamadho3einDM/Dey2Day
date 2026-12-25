import { getDb } from "@/lib/db";
import { TxAbort } from "@/lib/mysql";
import type { Actor } from "../permissions";
import { escapeLike } from "../sql-safety";
import { createInvoiceOn } from "./invoices";
import { getCustomerOn } from "./customers";
import { applyOrderStockOn, restoreOrderStockOn } from "./warehouse";
import { nextSequenceNumber } from "./schema";
import type {
  CakeOrder,
  CakeOrderInput,
  CakeOrderItem,
  OrderStatus,
  PaymentMethod,
} from "./types";
import { todayIso } from "./utils";

interface OrderRow {
  id: string;
  number: number;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  recipient_name: string;
  recipient_phone: string;
  category: string;
  title: string;
  flavor: string;
  weight_grams: number;
  layers: number;
  cake_text: string;
  items: string | null;
  order_date: string;
  delivery_date: string;
  delivery_time: string;
  agreed_price: number;
  discount: number;
  with_tax: number;
  deposit: number;
  deposit_method: PaymentMethod;
  carry_previous: number;
  status: OrderStatus;
  note: string;
  invoice_id: string | null;
  invoice_number: number | null;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

const SELECT_ORDERS = `
  SELECT o.*, i.number AS invoice_number
    FROM orders o
    LEFT JOIN invoices i ON i.id = o.invoice_id`;

function parseStoredItems(raw: string | null): CakeOrderItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object")
      .map((entry) => ({
        productId: typeof entry.productId === "string" && entry.productId ? entry.productId : null,
        category: String(entry.category ?? ""),
        title: String(entry.title ?? ""),
        unit: String(entry.unit ?? "عدد") || "عدد",
        quantity: Number(entry.quantity) || 1,
        layers: Number(entry.layers) || 0,
        flavor: String(entry.flavor ?? ""),
        weightGrams: Number(entry.weightGrams) || 0,
        unitPrice: Number(entry.unitPrice) || 0,
      }))
      .filter((item) => item.title.length > 0);
  } catch {
    return [];
  }
}

/** Orders saved before multi-line orders keep one line built from their own fields. */
function itemsOf(row: OrderRow): CakeOrderItem[] {
  const stored = parseStoredItems(row.items);
  if (stored.length > 0) return stored;
  return [
    {
      productId: null,
      category: row.category,
      title: row.title,
      unit: "عدد",
      quantity: 1,
      layers: Number(row.layers),
      flavor: row.flavor,
      weightGrams: Number(row.weight_grams),
      unitPrice: Number(row.agreed_price),
    },
  ];
}

function mapOrder(row: OrderRow): CakeOrder {
  return {
    id: row.id,
    number: Number(row.number),
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    recipientName: row.recipient_name,
    recipientPhone: row.recipient_phone,
    category: row.category,
    title: row.title,
    flavor: row.flavor,
    weightGrams: Number(row.weight_grams),
    layers: Number(row.layers),
    cakeText: row.cake_text,
    items: itemsOf(row),
    orderDate: row.order_date,
    deliveryDate: row.delivery_date,
    deliveryTime: row.delivery_time,
    agreedPrice: Number(row.agreed_price),
    discount: Number(row.discount),
    withTax: Number(row.with_tax ?? 0) === 1,
    deposit: Number(row.deposit),
    depositMethod: row.deposit_method ?? "cash",
    status: row.status,
    note: row.note,
    carryPrevious: Number(row.carry_previous ?? 0) === 1,
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoice_number === null ? null : Number(row.invoice_number),
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface OrderFilters {
  status?: OrderStatus | "all" | "open";
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
}

export async function listOrders(filters: OrderFilters = {}): Promise<CakeOrder[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.status && filters.status !== "all") {
    if (filters.status === "open") {
      where.push("o.status NOT IN ('delivered', 'settled', 'canceled')");
    } else {
      where.push("o.status = ?");
      params.push(filters.status);
    }
  }
  if (filters.from) {
    where.push("o.delivery_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("o.delivery_date <= ?");
    params.push(filters.to);
  }
  if (filters.q) {
    where.push("(o.customer_name LIKE ? ESCAPE '\' OR o.title LIKE ? ESCAPE '\' OR o.cake_text LIKE ? ESCAPE '\')");
    const like = `%${escapeLike(filters.q)}%`;
    params.push(like, like, like);
  }

  let sql = SELECT_ORDERS;
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY o.delivery_date ASC, o.delivery_time ASC";

  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(Math.min(Math.floor(filters.limit), 10000));
  }

  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<OrderRow>();
  return results.map(mapOrder);
}

export async function getOrder(id: string): Promise<CakeOrder | null> {
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_ORDERS} WHERE o.id = ?`)
    .bind(id)
    .first<OrderRow>();
  return row ? mapOrder(row) : null;
}

/**
 * Creates an order. The number comes from the sequence table inside the
 * transaction, so two requests can never take the same one.
 */
export type OrderCreation =
  | { ok: true; order: CakeOrder }
  | { ok: false; error: string; status: number };

export async function createOrder(
  input: CakeOrderInput,
  actor?: Actor,
): Promise<OrderCreation> {
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  return db.withTransaction(async (tx) => {
    const number = await nextSequenceNumber(tx, "orders");

    if (input.customerId) {
      const customer = await getCustomerOn(tx, input.customerId);
      if (customer && customer.balance > 0 && input.deposit < customer.balance) {
        throw new TxAbort<OrderCreation>({
          ok: false,
          error: `بیعانه باید دست‌کم بدهی قبلی مشتری (${customer.balance.toLocaleString("fa-IR")} تومان) را تسویه کند.`,
          status: 400,
        });
      }
    }

    await tx
      .prepare(
        `INSERT INTO orders
           (id, number, customer_id, customer_name, customer_phone, recipient_name,
            recipient_phone, category, title, flavor, weight_grams, layers, cake_text, items,
            order_date, delivery_date, delivery_time, agreed_price, discount, with_tax,
            deposit, deposit_method, carry_previous, status, note,
            created_by, created_by_name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'registered', ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        number,
        input.customerId,
        input.customerName,
        input.customerPhone,
        input.recipientName,
        input.recipientPhone,
        input.category,
        input.title,
        input.flavor,
        input.weightGrams,
        input.layers,
        input.cakeText,
        JSON.stringify(input.items),
        todayIso(),
        input.deliveryDate,
        input.deliveryTime,
        input.agreedPrice,
        input.discount,
        input.withTax ? 1 : 0,
        input.deposit,
        input.depositMethod,
        input.carryPrevious ? 1 : 0,
        input.note,
        actor?.id ?? "",
        actor?.name ?? "",
        now,
        now,
      )
      .run();

    await applyOrderStockOn(
      tx,
      {
        orderId: id,
        orderNumber: number,
        issueDate: todayIso(),
        items: input.items,
      },
      actor,
    );

    const row = await tx
      .prepare(`${SELECT_ORDERS} WHERE o.id = ?`)
      .bind(id)
      .first<OrderRow>();
    if (!row) throw new TxAbort<OrderCreation>({ ok: false, error: "سفارش ثبت شد اما بازیابی نشد.", status: 500 });
    return { ok: true, order: mapOrder(row) } satisfies OrderCreation;
  });
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<CakeOrder | null> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const row = await tx
      .prepare("SELECT id, status, number FROM orders WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string; status: string; number: number }>();
    if (!row) return null;

    if (status === "canceled" && row.status !== "canceled") {
      await restoreOrderStockOn(
        tx,
        { orderId: id, label: `لغو سفارش شماره ${row.number}` },
        undefined,
      );
    }

    await tx
      .prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
      .bind(status, new Date().toISOString(), id)
      .run();

    const updated = await tx
      .prepare(`${SELECT_ORDERS} WHERE o.id = ?`)
      .bind(id)
      .first<OrderRow>();
    return updated ? mapOrder(updated) : null;
  });
}

export async function deleteOrder(id: string): Promise<boolean> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const row = await tx
      .prepare("SELECT id, number FROM orders WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string; number: number }>();
    if (!row) return false;
    await restoreOrderStockOn(
      tx,
      { orderId: id, label: `حذف سفارش شماره ${row.number}` },
      undefined,
    );
    const result = await tx.prepare("DELETE FROM orders WHERE id = ?").bind(id).run();
    return Number(result.meta.changes ?? 0) > 0;
  });
}

export type OrderConversion =
  | { ok: true; invoiceNumber: number }
  | { ok: false; error: string; status: number };

/**
 * Turns a custom cake order into a sales invoice and keeps the deposit as the
 * first payment. The conversion and the link back to the order happen in one
 * transaction, and the order row is locked, so a second click cannot make a
 * second invoice for the same order.
 */
export async function convertOrderToInvoice(
  id: string,
  actor?: Actor,
): Promise<OrderConversion> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const row = await tx
      .prepare("SELECT * FROM orders WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<OrderRow>();
    if (!row) {
      throw new TxAbort<OrderConversion>({ ok: false, error: "سفارش پیدا نشد.", status: 404 });
    }
    const order = mapOrder(row);
    if (order.invoiceId) {
      throw new TxAbort<OrderConversion>({
        ok: false,
        error: "برای این سفارش قبلاً فاکتور ساخته شده است.",
        status: 409,
      });
    }
    if (order.agreedPrice <= 0) {
      throw new TxAbort<OrderConversion>({
        ok: false,
        error: "ابتدا مبلغ توافق‌شده را در سفارش ثبت کنید.",
        status: 400,
      });
    }

    // Only the note the customer wrote on the order. The items live in their
    // own invoice lines, not inside the note text.
    const result = await createInvoiceOn(tx, {
      type: order.withTax ? "official" : "unofficial",
      details: {},
      customerId: order.customerId,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      issueDate: todayIso(),
      deliveryDate: order.deliveryDate,
      deliveryTime: order.deliveryTime,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      note: order.note,
      discount: order.discount,
      withTax: order.withTax,
      paid: Math.min(
        order.deposit,
        order.agreedPrice + (order.withTax ? Math.round(order.agreedPrice * 0.1) : 0),
      ),
      carryPrevious: order.carryPrevious,
      method: order.depositMethod,
      sourceCardId: "",
      cheque: {
        chequeNumber: "",
        chequeBank: "",
        chequeOwner: "",
        chequeNationalId: "",
        chequeDate: "",
      },
      transfer: { transferCard: "", transferTracking: "" },
      status: "issued",
      skipStock: true,
      items: order.items.map((item) => ({
        productId: item.productId,
        category: item.category,
        title: item.title,
        unit: item.unit || "عدد",
        quantity: item.quantity,
        layers: item.layers,
        flavor: item.flavor,
        weightGrams: item.weightGrams,
        unitPrice: item.unitPrice,
        discount: 0,
      })),
    }, actor);

    if (!result.ok) throw new TxAbort<OrderConversion>(result);

    await tx
      .prepare("UPDATE orders SET invoice_id = ?, updated_at = ? WHERE id = ?")
      .bind(result.invoice.id, new Date().toISOString(), id)
      .run();

    return { ok: true, invoiceNumber: result.invoice.number } satisfies OrderConversion;
  });
}
