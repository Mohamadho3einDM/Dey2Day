import { getDb } from "@/lib/db";
import { TxAbort, type MySqlDatabase } from "@/lib/mysql";
import type { Actor } from "../permissions";
import { escapeLike } from "../sql-safety";
import type {
  WarehouseDirection,
  WarehouseItem,
  WarehouseItemInput,
  WarehouseMovement,
  WarehouseMovementInput,
  WarehouseMovementKind,
  WarehouseProductLink,
} from "./types";
import { todayIso } from "./utils";

interface ItemRow {
  id: string;
  name: string;
  unit: string;
  note: string;
  is_active: number;
  incoming: number | string | null;
  outgoing: number | string | null;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

interface MovementRow {
  id: string;
  item_id: string;
  item_name: string;
  direction: WarehouseDirection;
  quantity: number | string;
  unit: string;
  kind: WarehouseMovementKind;
  occurred_at: string;
  note: string;
  ref_type: string;
  ref_id: string;
  ref_label: string;
  created_by_name: string;
  created_at: string;
}

interface LinkRow {
  id: string;
  item_id: string;
  product_id: string;
  product_title: string | null;
  qty_per_unit: number | string;
}

function mapItem(row: ItemRow): WarehouseItem {
  const incoming = Number(row.incoming ?? 0);
  const outgoing = Number(row.outgoing ?? 0);
  return {
    id: row.id,
    name: row.name,
    unit: row.unit || "عدد",
    note: row.note ?? "",
    isActive: Number(row.is_active) === 1,
    incoming,
    outgoing,
    stock: incoming - outgoing,
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMovement(row: MovementRow): WarehouseMovement {
  return {
    id: row.id,
    itemId: row.item_id,
    itemName: row.item_name,
    direction: row.direction,
    quantity: Number(row.quantity),
    unit: row.unit || "عدد",
    kind: row.kind,
    occurredAt: row.occurred_at,
    note: row.note ?? "",
    refType: (row.ref_type === "invoice" || row.ref_type === "expense" ? row.ref_type : "") as
      | ""
      | "invoice"
      | "expense",
    refId: row.ref_id ?? "",
    refLabel: row.ref_label ?? "",
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
  };
}

/** Every warehouse item with its current stock (incoming − outgoing). */
export async function listWarehouseItems(): Promise<WarehouseItem[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT i.id, i.name, i.unit, i.note, i.is_active, i.created_by_name, i.created_at, i.updated_at,
              COALESCE(SUM(CASE WHEN m.direction = 'in' THEN m.quantity ELSE 0 END), 0) AS incoming,
              COALESCE(SUM(CASE WHEN m.direction = 'out' THEN m.quantity ELSE 0 END), 0) AS outgoing
         FROM warehouse_items i
         LEFT JOIN warehouse_movements m ON m.item_id = i.id
        GROUP BY i.id, i.name, i.unit, i.note, i.is_active, i.created_by_name, i.created_at, i.updated_at
        ORDER BY i.name ASC`,
    )
    .all<ItemRow>();
  return results.map(mapItem);
}

export interface WarehouseMovementFilters {
  itemId?: string;
  direction?: WarehouseDirection | "all";
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
}

export async function listWarehouseMovements(
  filters: WarehouseMovementFilters = {},
): Promise<WarehouseMovement[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.itemId) {
    where.push("item_id = ?");
    params.push(filters.itemId);
  }
  if (filters.direction && filters.direction !== "all") {
    where.push("direction = ?");
    params.push(filters.direction);
  }
  if (filters.from) {
    where.push("occurred_at >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("occurred_at <= ?");
    params.push(filters.to);
  }
  if (filters.q) {
    where.push("(item_name LIKE ? ESCAPE '\\' OR note LIKE ? ESCAPE '\\' OR ref_label LIKE ? ESCAPE '\\' OR created_by_name LIKE ? ESCAPE '\\')");
    const like = `%${escapeLike(filters.q)}%`;
    params.push(like, like, like, like);
  }

  let sql = "SELECT * FROM warehouse_movements";
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY occurred_at DESC, created_at DESC";
  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(Math.min(Math.floor(filters.limit), 10000));
  }
  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<MovementRow>();
  return results.map(mapMovement);
}

/** All product links, so the panel can show what each item feeds. */
export async function listWarehouseLinks(): Promise<WarehouseProductLink[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT l.id, l.item_id, l.product_id, l.qty_per_unit, p.title AS product_title
         FROM warehouse_product_links l
         LEFT JOIN products p ON p.id = l.product_id
        ORDER BY l.created_at ASC`,
    )
    .all<LinkRow>();
  return results.map((row) => ({
    id: row.id,
    itemId: row.item_id,
    productId: row.product_id,
    productTitle: row.product_title ?? "",
    qtyPerUnit: Number(row.qty_per_unit),
  }));
}

export type WarehouseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; status: number };

/** Adds a warehouse item. Names are unique so stock rows stay meaningful. */
export async function createWarehouseItem(
  input: WarehouseItemInput,
  actor?: Actor,
): Promise<WarehouseResult<WarehouseItem>> {
  const db = await getDb();
  const existing = await db
    .prepare("SELECT id FROM warehouse_items WHERE name = ? LIMIT 1")
    .bind(input.name)
    .first<{ id: string }>();
  if (existing) {
    return { ok: false, error: "کالایی با این نام در انبار ثبت شده است.", status: 409 };
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO warehouse_items
         (id, name, unit, note, is_active, created_by, created_by_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.name,
      input.unit,
      input.note,
      input.isActive ? 1 : 0,
      actor?.id ?? "",
      actor?.name ?? "",
      now,
      now,
    )
    .run();
  const item = (await listWarehouseItems()).find((row) => row.id === id);
  if (!item) throw new Error("کالای انبار ثبت شد اما بازیابی نشد.");
  return { ok: true, value: item };
}

export async function updateWarehouseItem(
  id: string,
  input: WarehouseItemInput,
): Promise<WarehouseResult<WarehouseItem>> {
  const db = await getDb();
  const existing = await db
    .prepare("SELECT id FROM warehouse_items WHERE id = ?")
    .bind(id)
    .first<{ id: string }>();
  if (!existing) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 };

  const duplicate = await db
    .prepare("SELECT id FROM warehouse_items WHERE name = ? AND id <> ? LIMIT 1")
    .bind(input.name, id)
    .first<{ id: string }>();
  if (duplicate) {
    return { ok: false, error: "کالایی با این نام در انبار ثبت شده است.", status: 409 };
  }

  await db
    .prepare(
      `UPDATE warehouse_items SET name = ?, unit = ?, note = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    )
    .bind(input.name, input.unit, input.note, input.isActive ? 1 : 0, new Date().toISOString(), id)
    .run();
  const item = (await listWarehouseItems()).find((row) => row.id === id);
  if (!item) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 };
  return { ok: true, value: item };
}

/**
 * Removes an item together with its own ledger rows and product links
 * (the foreign keys cascade). Invoices and expenses keep their own records.
 */
export async function deleteWarehouseItem(id: string): Promise<WarehouseResult<null>> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const item = await tx
      .prepare("SELECT id FROM warehouse_items WHERE id = ? FOR UPDATE")
      .bind(id)
      .first<{ id: string }>();
    if (!item) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;
    await tx.prepare("DELETE FROM warehouse_items WHERE id = ?").bind(id).run();
    return { ok: true, value: null } as const;
  });
}

export interface StockMovementRow {
  itemId: string;
  direction: WarehouseDirection;
  quantity: number;
  kind: WarehouseMovementKind;
  occurredAt: string;
  note: string;
  refType?: "" | "invoice" | "expense";
  refId?: string;
  refLabel?: string;
  reversesId?: string;
}

/**
 * Writes one ledger row inside the caller's transaction.
 * Locks the item row first so two movements cannot race on the same item.
 * Returns the new movement id, or "" when the item no longer exists.
 */
export async function recordStockMovementOn(
  tx: MySqlDatabase,
  input: StockMovementRow,
  actor?: Actor,
): Promise<string> {
  const item = await tx
    .prepare("SELECT id, name, unit FROM warehouse_items WHERE id = ? FOR UPDATE")
    .bind(input.itemId)
    .first<{ id: string; name: string; unit: string }>();
  if (!item) return "";
  const quantity = Math.round(Number(input.quantity) * 10000) / 10000;
  if (!(quantity > 0)) return "";

  const id = crypto.randomUUID();
  await tx
    .prepare(
      `INSERT INTO warehouse_movements
         (id, item_id, item_name, direction, quantity, unit, kind, occurred_at, note,
          ref_type, ref_id, ref_label, reverses_id, created_by, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      item.id,
      item.name,
      input.direction,
      quantity,
      item.unit || "عدد",
      input.kind,
      input.occurredAt || todayIso(),
      input.note ?? "",
      input.refType ?? "",
      input.refId ?? "",
      input.refLabel ?? "",
      input.reversesId ?? "",
      actor?.id ?? "",
      actor?.name ?? "",
      new Date().toISOString(),
    )
    .run();
  return id;
}

/** Manual in/out written by a panel user (raw material used, correction...). */
export async function createManualMovement(
  input: WarehouseMovementInput,
  actor?: Actor,
): Promise<WarehouseResult<WarehouseMovement>> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const item = await tx
      .prepare("SELECT id, name FROM warehouse_items WHERE id = ?")
      .bind(input.itemId)
      .first<{ id: string; name: string }>();
    if (!item) {
      return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;
    }
    const id = await recordStockMovementOn(
      tx,
      {
        itemId: input.itemId,
        direction: input.direction,
        quantity: input.quantity,
        kind: input.direction === "in" ? "manual_in" : "manual_out",
        occurredAt: input.occurredAt,
        note: input.note,
      },
      actor,
    );
    if (!id) return { ok: false, error: "ثبت گردش انبار ناموفق بود.", status: 400 } as const;
    const row = await tx
      .prepare("SELECT * FROM warehouse_movements WHERE id = ?")
      .bind(id)
      .first<MovementRow>();
    if (!row) return { ok: false, error: "ثبت گردش انبار ناموفق بود.", status: 500 } as const;
    return { ok: true, value: mapMovement(row) } as const;
  });
}

/** Only a manual row can be removed; sale and purchase rows follow their record. */
export async function deleteManualMovement(id: string): Promise<WarehouseResult<null>> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT kind FROM warehouse_movements WHERE id = ?")
    .bind(id)
    .first<{ kind: string }>();
  if (!row) return { ok: false, error: "گردش انبار پیدا نشد.", status: 404 };
  if (row.kind !== "manual_in" && row.kind !== "manual_out") {
    return {
      ok: false,
      error: "فقط ورود و خروج دستی حذف می‌شود؛ گردش فاکتور و خرید خودکار است.",
      status: 409,
    };
  }
  await db.prepare("DELETE FROM warehouse_movements WHERE id = ?").bind(id).run();
  return { ok: true, value: null };
}

export interface ProductLinkInput {
  productId: string;
  qtyPerUnit: number;
}

/** Replaces the product recipe of one item: which products use it and how much. */
export async function setItemProductLinks(
  itemId: string,
  links: ProductLinkInput[],
): Promise<WarehouseResult<WarehouseProductLink[]>> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const item = await tx
      .prepare("SELECT id FROM warehouse_items WHERE id = ?")
      .bind(itemId)
      .first<{ id: string }>();
    if (!item) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;

    const clean = new Map<string, number>();
    for (const link of links.slice(0, 60)) {
      if (!link.productId) continue;
      const qty = Math.round(Number(link.qtyPerUnit) * 10000) / 10000;
      if (!(qty > 0)) continue;
      clean.set(link.productId, qty);
    }
    for (const productId of clean.keys()) {
      const exists = await tx
        .prepare("SELECT id FROM products WHERE id = ?")
        .bind(productId)
        .first<{ id: string }>();
      if (!exists) {
        return { ok: false, error: "یکی از محصولات انتخاب‌شده پیدا نشد.", status: 404 } as const;
      }
    }

    await tx.prepare("DELETE FROM warehouse_product_links WHERE item_id = ?").bind(itemId).run();
    const now = new Date().toISOString();
    for (const [productId, qty] of clean) {
      await tx
        .prepare(
          `INSERT INTO warehouse_product_links (id, item_id, product_id, qty_per_unit, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), itemId, productId, qty, now)
        .run();
    }
    // Read back inside the transaction: a pool query would miss uncommitted rows.
    const { results } = await tx
      .prepare(
        `SELECT l.id, l.item_id, l.product_id, l.qty_per_unit, p.title AS product_title
           FROM warehouse_product_links l
           LEFT JOIN products p ON p.id = l.product_id
          WHERE l.item_id = ?
          ORDER BY l.created_at ASC`,
      )
      .bind(itemId)
      .all<LinkRow>();
    return {
      ok: true,
      value: results.map((row) => ({
        id: row.id,
        itemId: row.item_id,
        productId: row.product_id,
        productTitle: row.product_title ?? "",
        qtyPerUnit: Number(row.qty_per_unit),
      })),
    } as const;
  });
}

/**
 * Takes items out of stock for a final invoice.
 *
 * For every invoice line with a product, each linked warehouse item goes out
 * by `line quantity × qty per unit`. Lines without a product, and products
 * without links, change nothing. A missing item is skipped, so an invoice is
 * never blocked by the warehouse.
 */
export async function applyInvoiceStockOn(
  tx: MySqlDatabase,
  params: {
    invoiceId: string;
    invoiceNumber: number;
    issueDate: string;
    items: { productId?: string | null; title: string; quantity: number }[];
  },
  actor?: Actor,
): Promise<void> {
  const productIds = [
    ...new Set(
      params.items
        .map((item) => item.productId)
        .filter((value): value is string => typeof value === "string" && value.length > 0),
    ),
  ];
  if (productIds.length === 0) return;

  const placeholders = productIds.map(() => "?").join(", ");
  const { results: links } = await tx
    .prepare(
      `SELECT item_id, product_id, qty_per_unit FROM warehouse_product_links
        WHERE product_id IN (${placeholders})
        ORDER BY item_id ASC`,
    )
    .bind(...productIds)
    .all<{ item_id: string; product_id: string; qty_per_unit: number }>();
  if (links.length === 0) return;

  for (const item of params.items) {
    if (!item.productId) continue;
    const itemLinks = links.filter((link) => link.product_id === item.productId);
    for (const link of itemLinks) {
      const quantity = Number(item.quantity) * Number(link.qty_per_unit);
      if (!(quantity > 0)) continue;
      await recordStockMovementOn(
        tx,
        {
          itemId: link.item_id,
          direction: "out",
          quantity,
          kind: "sale",
          occurredAt: params.issueDate,
          note: `فروش: ${item.title}`,
          refType: "invoice",
          refId: params.invoiceId,
          refLabel: `فاکتور شماره ${params.invoiceNumber}`,
        },
        actor,
      );
    }
  }
}

/**
 * Puts back what `applyInvoiceStockOn` took out (cancel or delete of an
 * invoice). Each original sale row gets at most one return row, so calling
 * this twice never adds stock twice.
 */
export async function restoreInvoiceStockOn(
  tx: MySqlDatabase,
  params: { invoiceId: string; label: string },
  actor?: Actor,
): Promise<void> {
  const { results: sales } = await tx
    .prepare(
      `SELECT m.id, m.item_id, m.quantity, m.unit, m.note
         FROM warehouse_movements m
        WHERE m.ref_type = 'invoice' AND m.ref_id = ? AND m.kind = 'sale'
          AND NOT EXISTS (
            SELECT 1 FROM warehouse_movements r WHERE r.reverses_id = m.id
          )`,
    )
    .bind(params.invoiceId)
    .all<{ id: string; item_id: string; quantity: number; unit: string; note: string }>();
  if (sales.length === 0) return;

  for (const sale of sales) {
    await recordStockMovementOn(
      tx,
      {
        itemId: sale.item_id,
        direction: "in",
        quantity: Number(sale.quantity),
        kind: "sale_return",
        occurredAt: todayIso(),
        note: `برگشت کالا — ${params.label}`,
        refType: "invoice",
        refId: params.invoiceId,
        refLabel: params.label,
        reversesId: sale.id,
      },
      actor,
    );
  }
}

/** Adds a purchase to stock from the expense that paid for it. */
export async function applyPurchaseStockOn(
  tx: MySqlDatabase,
  params: {
    expenseId: string;
    itemId: string;
    quantity: number;
    spentAt: string;
    title: string;
  },
  actor?: Actor,
): Promise<void> {
  if (!params.itemId || !(params.quantity > 0)) return;
  await recordStockMovementOn(
    tx,
    {
      itemId: params.itemId,
      direction: "in",
      quantity: params.quantity,
      kind: "purchase",
      occurredAt: params.spentAt,
      note: `خرید: ${params.title}`,
      refType: "expense",
      refId: params.expenseId,
      refLabel: `هزینه: ${params.title}`,
    },
    actor,
  );
}

/** Takes back what a deleted purchase added; never twice for the same row. */
export async function restorePurchaseStockOn(
  tx: MySqlDatabase,
  params: { expenseId: string; title: string },
  actor?: Actor,
): Promise<void> {
  const { results: purchases } = await tx
    .prepare(
      `SELECT m.id, m.item_id, m.quantity
         FROM warehouse_movements m
        WHERE m.ref_type = 'expense' AND m.ref_id = ? AND m.kind = 'purchase'
          AND NOT EXISTS (
            SELECT 1 FROM warehouse_movements r WHERE r.reverses_id = m.id
          )`,
    )
    .bind(params.expenseId)
    .all<{ id: string; item_id: string; quantity: number }>();

  for (const purchase of purchases) {
    await recordStockMovementOn(
      tx,
      {
        itemId: purchase.item_id,
        direction: "out",
        quantity: Number(purchase.quantity),
        kind: "purchase_return",
        occurredAt: todayIso(),
        note: `حذف هزینه: ${params.title}`,
        refType: "expense",
        refId: params.expenseId,
        refLabel: `حذف هزینه: ${params.title}`,
        reversesId: purchase.id,
      },
      actor,
    );
  }
}

/** True when the item id names a real warehouse item. */
export async function warehouseItemExistsOn(
  tx: MySqlDatabase,
  itemId: string,
): Promise<boolean> {
  if (!itemId) return false;
  const row = await tx
    .prepare("SELECT id FROM warehouse_items WHERE id = ?")
    .bind(itemId)
    .first<{ id: string }>();
  return Boolean(row);
}

export { TxAbort };
