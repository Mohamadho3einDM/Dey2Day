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
  WarehouseStorage,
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

/**
 * Each store has its own three tables with the same columns.
 * The refrigerated store never shares a row with the non-refrigerated store.
 */
const TABLES: Record<WarehouseStorage, { items: string; movements: string; links: string }> = {
  dry: {
    items: "warehouse_items",
    movements: "warehouse_movements",
    links: "warehouse_product_links",
  },
  cold: {
    items: "cold_warehouse_items",
    movements: "cold_warehouse_movements",
    links: "cold_warehouse_product_links",
  },
};
const STORAGES: WarehouseStorage[] = ["dry", "cold"];

function mapItem(row: ItemRow, storage: WarehouseStorage): WarehouseItem {
  const incoming = Number(row.incoming ?? 0);
  const outgoing = Number(row.outgoing ?? 0);
  return {
    id: row.id,
    storage,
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

function mapMovement(row: MovementRow, storage: WarehouseStorage): WarehouseMovement {
  return {
    id: row.id,
    storage,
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
  const results: WarehouseItem[] = [];
  for (const storage of STORAGES) {
    const t = TABLES[storage];
    const { results: rows } = await db
      .prepare(
        `SELECT i.id, i.name, i.unit, i.note, i.is_active, i.created_by_name, i.created_at, i.updated_at,
                COALESCE(SUM(CASE WHEN m.direction = 'in' THEN m.quantity ELSE 0 END), 0) AS incoming,
                COALESCE(SUM(CASE WHEN m.direction = 'out' THEN m.quantity ELSE 0 END), 0) AS outgoing
           FROM ${t.items} i
           LEFT JOIN ${t.movements} m ON m.item_id = i.id
          GROUP BY i.id, i.name, i.unit, i.note, i.is_active, i.created_by_name, i.created_at, i.updated_at
          ORDER BY i.name ASC`,
      )
      .all<ItemRow>();
    results.push(...rows.map((row) => mapItem(row, storage)));
  }
  return results.sort((a, b) => a.name.localeCompare(b.name, "fa"));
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
  const all: WarehouseMovement[] = [];
  for (const storage of STORAGES) {
    const table = TABLES[storage].movements;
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

    let sql = `SELECT * FROM ${table}`;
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
    all.push(...results.map((row) => mapMovement(row, storage)));
  }
  all.sort((a, b) =>
    a.occurredAt === b.occurredAt
      ? b.createdAt.localeCompare(a.createdAt)
      : b.occurredAt.localeCompare(a.occurredAt),
  );
  if (filters.limit && filters.limit > 0) return all.slice(0, filters.limit);
  return all;
}

/** All product links, so the panel can show what each item feeds. */
export async function listWarehouseLinks(): Promise<WarehouseProductLink[]> {
  const db = await getDb();
  const links: WarehouseProductLink[] = [];
  for (const storage of STORAGES) {
    const table = TABLES[storage].links;
    const { results } = await db
      .prepare(
        `SELECT l.id, l.item_id, l.product_id, l.qty_per_unit, p.title AS product_title
           FROM ${table} l
           LEFT JOIN products p ON p.id = l.product_id
          ORDER BY l.created_at ASC`,
      )
      .all<LinkRow>();
    links.push(
      ...results.map((row) => ({
        id: row.id,
        storage,
        itemId: row.item_id,
        productId: row.product_id,
        productTitle: row.product_title ?? "",
        qtyPerUnit: Number(row.qty_per_unit),
      })),
    );
  }
  return links;
}

/** Finds which store table holds this item id, or null when no store does. */
async function findItemStorage(
  db: MySqlDatabase,
  itemId: string,
  lock = false,
): Promise<WarehouseStorage | null> {
  for (const storage of STORAGES) {
    const table = TABLES[storage].items;
    const row = await db
      .prepare(`SELECT id FROM ${table} WHERE id = ?${lock ? " FOR UPDATE" : ""}`)
      .bind(itemId)
      .first<{ id: string }>();
    if (row) return storage;
  }
  return null;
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
  const itemsTable = TABLES[input.storage].items;
  const existing = await db
    .prepare(`SELECT id FROM ${itemsTable} WHERE name = ? LIMIT 1`)
    .bind(input.name)
    .first<{ id: string }>();
  if (existing) {
    return { ok: false, error: "کالایی با این نام در این انبار ثبت شده است.", status: 409 };
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO ${itemsTable}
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
  if (input.initialQuantity > 0) {
    await createManualMovement(
      {
        itemId: id,
        direction: "in",
        quantity: input.initialQuantity,
        unit: input.unit,
        occurredAt: todayIso(),
        note: "موجودی اولیه",
      },
      actor,
    );
  }
  const item = (await listWarehouseItems()).find((row) => row.id === id);
  if (!item) throw new Error("کالای انبار ثبت شد اما بازیابی نشد.");
  return { ok: true, value: item };
}

export async function updateWarehouseItem(
  id: string,
  input: WarehouseItemInput,
): Promise<WarehouseResult<WarehouseItem>> {
  const db = await getDb();
  const storage = await findItemStorage(db, id);
  if (!storage) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 };
  const itemsTable = TABLES[storage].items;

  const duplicate = await db
    .prepare(`SELECT id FROM ${itemsTable} WHERE name = ? AND id <> ? LIMIT 1`)
    .bind(input.name, id)
    .first<{ id: string }>();
  if (duplicate) {
    return { ok: false, error: "کالایی با این نام در این انبار ثبت شده است.", status: 409 };
  }

  await db
    .prepare(
      `UPDATE ${itemsTable} SET name = ?, unit = ?, note = ?, is_active = ?, updated_at = ? WHERE id = ?`,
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
    const storage = await findItemStorage(tx, id, true);
    if (!storage) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;
    const itemsTable = TABLES[storage].items;
    await tx.prepare(`DELETE FROM ${itemsTable} WHERE id = ?`).bind(id).run();
    return { ok: true, value: null } as const;
  });
}

export interface StockMovementRow {
  itemId: string;
  direction: WarehouseDirection;
  quantity: number;
  unit?: string;
  kind: WarehouseMovementKind;
  occurredAt: string;
  note: string;
  refType?: "" | "invoice" | "expense" | "order";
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
  let item: { id: string; name: string; unit: string; storage: WarehouseStorage } | null = null;
  for (const storage of STORAGES) {
    const table = TABLES[storage].items;
    const found = await tx
      .prepare(`SELECT id, name, unit FROM ${table} WHERE id = ? FOR UPDATE`)
      .bind(input.itemId)
      .first<{ id: string; name: string; unit: string }>();
    if (found) {
      item = { ...found, storage };
      break;
    }
  }
  if (!item) return "";
  const quantity = Math.round(Number(input.quantity) * 10000) / 10000;
  if (!(quantity > 0)) return "";

  const id = crypto.randomUUID();
  const movementsTable = TABLES[item.storage].movements;
  await tx
    .prepare(
      `INSERT INTO ${movementsTable}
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
      input.unit || item.unit || "عدد",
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
    const storage = await findItemStorage(tx, input.itemId);
    if (!storage) {
      return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;
    }
    const id = await recordStockMovementOn(
      tx,
      {
        itemId: input.itemId,
        direction: input.direction,
        quantity: input.quantity,
        unit: input.unit,
        kind: input.direction === "in" ? "manual_in" : "manual_out",
        occurredAt: input.occurredAt,
        note: input.note,
      },
      actor,
    );
    if (!id) return { ok: false, error: "ثبت گردش انبار ناموفق بود.", status: 400 } as const;
    const row = await tx
      .prepare(`SELECT * FROM ${TABLES[storage].movements} WHERE id = ?`)
      .bind(id)
      .first<MovementRow>();
    if (!row) return { ok: false, error: "ثبت گردش انبار ناموفق بود.", status: 500 } as const;
    return { ok: true, value: mapMovement(row, storage) } as const;
  });
}

/** Only a manual row can be removed; sale and purchase rows follow their record. */
export async function deleteManualMovement(id: string): Promise<WarehouseResult<null>> {
  const db = await getDb();
  let storage: WarehouseStorage | null = null;
  let row: { kind: string } | null = null;
  for (const store of STORAGES) {
    const table = TABLES[store].movements;
    row = await db
      .prepare(`SELECT kind FROM ${table} WHERE id = ?`)
      .bind(id)
      .first<{ kind: string }>();
    if (row) {
      storage = store;
      break;
    }
  }
  if (!row || !storage) return { ok: false, error: "گردش انبار پیدا نشد.", status: 404 };
  if (row.kind !== "manual_in" && row.kind !== "manual_out") {
    return {
      ok: false,
      error: "فقط ورود و خروج دستی حذف می‌شود؛ گردش فاکتور و خرید خودکار است.",
      status: 409,
    };
  }
  await db
    .prepare(`DELETE FROM ${TABLES[storage].movements} WHERE id = ?`)
    .bind(id)
    .run();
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
    const storage = await findItemStorage(tx, itemId);
    if (!storage) return { ok: false, error: "کالای انبار پیدا نشد.", status: 404 } as const;
    const linksTable = TABLES[storage].links;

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

    await tx.prepare(`DELETE FROM ${linksTable} WHERE item_id = ?`).bind(itemId).run();
    const now = new Date().toISOString();
    for (const [productId, qty] of clean) {
      await tx
        .prepare(
          `INSERT INTO ${linksTable} (id, item_id, product_id, qty_per_unit, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), itemId, productId, qty, now)
        .run();
    }
    // Read back inside the transaction: a pool query would miss uncommitted rows.
    const { results } = await tx
      .prepare(
        `SELECT l.id, l.item_id, l.product_id, l.qty_per_unit, p.title AS product_title
           FROM ${linksTable} l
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
        storage,
        itemId: row.item_id,
        productId: row.product_id,
        productTitle: row.product_title ?? "",
        qtyPerUnit: Number(row.qty_per_unit),
      })),
    } as const;
  });
}

/** How many base units one selling unit equals (عدد=1, باکس۸تایی=8, ...). */
export function unitMultiplier(unit: string): number {
  const trimmed = String(unit ?? "").trim();
  if (trimmed === "باکس۸تایی") return 8;
  if (trimmed === "باکس ۱۶تایی") return 16;
  if (trimmed === "باکس16تایی") return 16;
  const match = trimmed.match(/(?:باکس|box)\s*(\d+)/i);
  if (match) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 1;
}

/**
 * Takes items out of stock for a final invoice.
 *
 * For every invoice line with a product, each linked warehouse item goes out
 * by `line quantity × selling-unit conversion × qty per unit`. Lines without
 * a product, and products without links, change nothing. A missing item is
 * skipped, so an invoice is never blocked by the warehouse.
 */
export async function applyInvoiceStockOn(
  tx: MySqlDatabase,
  params: {
    invoiceId: string;
    invoiceNumber: number;
    issueDate: string;
    items: { productId?: string | null; title: string; unit: string; quantity: number }[];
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
  const links: { item_id: string; product_id: string; qty_per_unit: number }[] = [];
  for (const storage of STORAGES) {
    const { results } = await tx
      .prepare(
        `SELECT item_id, product_id, qty_per_unit FROM ${TABLES[storage].links}
          WHERE product_id IN (${placeholders})
          ORDER BY item_id ASC`,
      )
      .bind(...productIds)
      .all<{ item_id: string; product_id: string; qty_per_unit: number }>();
    links.push(...results);
  }
  if (links.length === 0) return;

  // Read each product's base unit so the selling unit can be converted.
  const { results: productRows } = await tx
    .prepare(`SELECT id, COALESCE(unit, 'عدد') AS unit FROM products WHERE id IN (${placeholders})`)
    .bind(...productIds)
    .all<{ id: string; unit: string }>();
  const productUnitById = new Map(productRows.map((row) => [row.id, row.unit]));

  for (const item of params.items) {
    if (!item.productId) continue;
    const itemLinks = links.filter((link) => link.product_id === item.productId);
    const productUnit = productUnitById.get(item.productId) ?? "عدد";
    const conversion = unitMultiplier(item.unit) / unitMultiplier(productUnit);
    for (const link of itemLinks) {
      const quantity = Number(item.quantity) * conversion * Number(link.qty_per_unit);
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
  const sales: { id: string; item_id: string; quantity: number; unit: string; note: string }[] = [];
  for (const storage of STORAGES) {
    const table = TABLES[storage].movements;
    const { results } = await tx
      .prepare(
        `SELECT m.id, m.item_id, m.quantity, m.unit, m.note
           FROM ${table} m
          WHERE m.ref_type = 'invoice' AND m.ref_id = ? AND m.kind = 'sale'
            AND NOT EXISTS (
              SELECT 1 FROM ${table} r WHERE r.reverses_id = m.id
            )`,
      )
      .bind(params.invoiceId)
      .all<{ id: string; item_id: string; quantity: number; unit: string; note: string }>();
    sales.push(...results);
  }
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
  const purchases: { id: string; item_id: string; quantity: number }[] = [];
  for (const storage of STORAGES) {
    const table = TABLES[storage].movements;
    const { results } = await tx
      .prepare(
        `SELECT m.id, m.item_id, m.quantity
           FROM ${table} m
          WHERE m.ref_type = 'expense' AND m.ref_id = ? AND m.kind = 'purchase'
            AND NOT EXISTS (
              SELECT 1 FROM ${table} r WHERE r.reverses_id = m.id
            )`,
      )
      .bind(params.expenseId)
      .all<{ id: string; item_id: string; quantity: number }>();
    purchases.push(...results);
  }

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
  return (await findItemStorage(tx, itemId)) !== null;
}

/**
 * Takes items out of stock for a registered order.
 */
export async function applyOrderStockOn(
  tx: MySqlDatabase,
  params: {
    orderId: string;
    orderNumber: number;
    issueDate: string;
    items: { productId?: string | null; title: string; unit?: string; quantity: number }[];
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
  const links: { item_id: string; product_id: string; qty_per_unit: number }[] = [];
  for (const storage of STORAGES) {
    const { results } = await tx
      .prepare(
        `SELECT item_id, product_id, qty_per_unit FROM ${TABLES[storage].links}
          WHERE product_id IN (${placeholders})
          ORDER BY item_id ASC`,
      )
      .bind(...productIds)
      .all<{ item_id: string; product_id: string; qty_per_unit: number }>();
    links.push(...results);
  }
  if (links.length === 0) return;

  const { results: productRows } = await tx
    .prepare(`SELECT id, COALESCE(unit, 'عدد') AS unit FROM products WHERE id IN (${placeholders})`)
    .bind(...productIds)
    .all<{ id: string; unit: string }>();
  const productUnitById = new Map(productRows.map((row) => [row.id, row.unit]));

  for (const item of params.items) {
    if (!item.productId) continue;
    const itemLinks = links.filter((link) => link.product_id === item.productId);
    const productUnit = productUnitById.get(item.productId) ?? "عدد";
    const conversion = unitMultiplier(item.unit || "عدد") / unitMultiplier(productUnit);
    for (const link of itemLinks) {
      const quantity = Number(item.quantity) * conversion * Number(link.qty_per_unit);
      if (!(quantity > 0)) continue;
      await recordStockMovementOn(
        tx,
        {
          itemId: link.item_id,
          direction: "out",
          quantity,
          kind: "sale",
          occurredAt: params.issueDate,
          note: `سفارش: ${item.title}`,
          refType: "order",
          refId: params.orderId,
          refLabel: `سفارش شماره ${params.orderNumber}`,
        },
        actor,
      );
    }
  }
}

/** Puts back what `applyOrderStockOn` took out. */
export async function restoreOrderStockOn(
  tx: MySqlDatabase,
  params: { orderId: string; label: string },
  actor?: Actor,
): Promise<void> {
  const sales: { id: string; item_id: string; quantity: number; unit: string; note: string }[] = [];
  for (const storage of STORAGES) {
    const table = TABLES[storage].movements;
    const { results } = await tx
      .prepare(
        `SELECT m.id, m.item_id, m.quantity, m.unit, m.note
           FROM ${table} m
          WHERE m.ref_type = 'order' AND m.ref_id = ? AND m.kind = 'sale'
            AND NOT EXISTS (
              SELECT 1 FROM ${table} r WHERE r.reverses_id = m.id
            )`,
      )
      .bind(params.orderId)
      .all<{ id: string; item_id: string; quantity: number; unit: string; note: string }>();
    sales.push(...results);
  }
  if (sales.length === 0) return;

  for (const sale of sales) {
    await recordStockMovementOn(
      tx,
      {
        itemId: sale.item_id,
        direction: "in",
        quantity: Number(sale.quantity),
        unit: sale.unit,
        kind: "sale_return",
        occurredAt: todayIso(),
        note: `برگشت کالا — ${params.label}`,
        refType: "order",
        refId: params.orderId,
        refLabel: params.label,
        reversesId: sale.id,
      },
      actor,
    );
  }
}

export { TxAbort };
