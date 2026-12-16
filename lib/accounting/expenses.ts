import { getDb } from "@/lib/db";
import { TxAbort, type MySqlDatabase } from "@/lib/mysql";
import type { Actor } from "../permissions";
import { escapeLike } from "../sql-safety";
import {
  LEGACY_CARD_CODES,
  lockSourceCardOn,
  postCardTransactionOn,
  removeCardTransactionOn,
} from "./source-cards";
import type { Expense, ExpenseInput } from "./types";
import {
  applyPurchaseStockOn,
  restorePurchaseStockOn,
  warehouseItemExistsOn,
} from "./warehouse";

interface ExpenseRow {
  id: string;
  title: string;
  category: string;
  amount: number;
  quantity: number;
  weight_note: string;
  brand: string;
  shop_name: string;
  spent_at: string;
  method: "cash" | "card" | "transfer" | "cheque" | "other";
  source_account: string;
  source_card_id: string | null;
  source_card_name: string;
  cheque_number: string;
  cheque_bank: string;
  cheque_owner: string;
  cheque_national_id: string;
  cheque_date: string;
  transfer_card_to: string;
  attachment_url: string;
  attachment_name: string;
  warehouse_item_id: string | null;
  warehouse_qty: number | null;
  note: string;
  created_by_name: string;
  created_at: string;
}

function mapExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: Number(row.amount),
    quantity: Number(row.quantity ?? 1) || 1,
    weightNote: row.weight_note ?? "",
    brand: row.brand ?? "",
    shopName: row.shop_name ?? "",
    spentAt: row.spent_at,
    method: row.method,
    sourceAccount: (row.source_account ?? "") as Expense["sourceAccount"],
    sourceCardId: row.source_card_id ?? "",
    sourceCardName: row.source_card_name ?? "",
    chequeNumber: row.cheque_number ?? "",
    chequeBank: row.cheque_bank ?? "",
    chequeOwner: row.cheque_owner ?? "",
    chequeNationalId: row.cheque_national_id ?? "",
    chequeDate: row.cheque_date ?? "",
    transferCardTo: row.transfer_card_to ?? "",
    attachmentUrl: row.attachment_url ?? "",
    attachmentName: row.attachment_name ?? "",
    warehouseItemId: row.warehouse_item_id ?? "",
    warehouseQty: Number(row.warehouse_qty ?? 0) || 0,
    note: row.note,
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
  };
}

export interface ExpenseFilters {
  category?: string;
  from?: string;
  to?: string;
  q?: string;
  /** Defined source card id, or a legacy fixed code ('perinaz'...). */
  sourceCardId?: string;
  limit?: number;
}

export async function listExpenses(filters: ExpenseFilters = {}): Promise<Expense[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.category && filters.category !== "all") {
    where.push("category = ?");
    params.push(filters.category);
  }
  if (filters.sourceCardId) {
    if (LEGACY_CARD_CODES[filters.sourceCardId]) {
      where.push("(source_card_id = ? OR (source_card_id IS NULL AND source_account = ?))");
      params.push(filters.sourceCardId, filters.sourceCardId);
    } else {
      where.push("source_card_id = ?");
      params.push(filters.sourceCardId);
    }
  }
  if (filters.from) {
    where.push("spent_at >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("spent_at <= ?");
    params.push(filters.to);
  }
  if (filters.q) {
    where.push("(title LIKE ? ESCAPE '\' OR note LIKE ? ESCAPE '\')");
    const like = `%${escapeLike(filters.q)}%`;
    params.push(like, like);
  }

  let sql = "SELECT * FROM expenses";
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY spent_at DESC, created_at DESC";

  if (filters.limit && filters.limit > 0) {
    sql += " LIMIT ?";
    params.push(Math.min(Math.floor(filters.limit), 10000));
  }

  const { results } = await db
    .prepare(sql)
    .bind(...params)
    .all<ExpenseRow>();
  return results.map(mapExpense);
}

/** Resolves a legacy fixed code to its seeded card id, on this handle. */
async function resolveCardId(
  db: MySqlDatabase,
  input: ExpenseInput,
): Promise<string> {
  if (input.sourceCardId) return input.sourceCardId;
  if (!input.sourceAccount) return "";
  const name = LEGACY_CARD_CODES[input.sourceAccount];
  if (!name) return "";
  const row = await db
    .prepare("SELECT id FROM source_cards WHERE name = ? ORDER BY created_at ASC LIMIT 1")
    .bind(name)
    .first<{ id: string }>();
  return row?.id ?? "";
}

export async function createExpense(
  input: ExpenseInput,
  actor?: Actor,
): Promise<Expense> {
  const db = await getDb();
  const id = crypto.randomUUID();

  await db.withTransaction(async (tx) => {
    const cardId = await resolveCardId(tx, input);
    let cardName = "";
    if (cardId) {
      const card = await lockSourceCardOn(tx, cardId);
      if (!card) {
        throw new TxAbort<never>({ ok: false, error: "کارت مبدا پیدا نشد.", status: 404 } as never);
      }
      if (!card.is_active) {
        throw new TxAbort<never>({ ok: false, error: "این کارت غیرفعال است.", status: 409 } as never);
      }
      cardName = card.name;
    }

    // A purchase adds its quantity to stock only when that item really exists.
    let warehouseItemId: string | null = null;
    let warehouseQty = 0;
    if (input.warehouseItemId && input.warehouseQty > 0) {
      if (await warehouseItemExistsOn(tx, input.warehouseItemId)) {
        warehouseItemId = input.warehouseItemId;
        warehouseQty = input.warehouseQty;
      }
    }

    await tx
      .prepare(
        `INSERT INTO expenses
           (id, title, category, amount, quantity, weight_note, brand, shop_name, spent_at, method, source_account,
            source_card_id, source_card_name,
            cheque_number, cheque_bank, cheque_owner, cheque_national_id, cheque_date,
            transfer_card_to, attachment_url, attachment_name, note,
            warehouse_item_id, warehouse_qty,
            created_by, created_by_name, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        input.title,
        input.category,
        input.amount,
        input.quantity,
        input.weightNote,
        input.brand,
        input.shopName,
        input.spentAt,
        input.method,
        input.sourceAccount,
        cardId || null,
        cardName,
        input.chequeNumber,
        input.chequeBank,
        input.chequeOwner,
        input.chequeNationalId,
        input.chequeDate,
        input.transferCardTo,
        input.attachmentUrl,
        input.attachmentName,
        input.note,
        warehouseItemId,
        warehouseQty,
        actor?.id ?? "",
        actor?.name ?? "",
        new Date().toISOString(),
      )
      .run();

    // A purchase enters the warehouse in the same transaction as its expense.
    if (warehouseItemId && warehouseQty > 0) {
      await applyPurchaseStockOn(
        tx,
        {
          expenseId: id,
          itemId: warehouseItemId,
          quantity: warehouseQty,
          spentAt: input.spentAt,
          title: input.title,
        },
        actor,
      );
    }

    // One withdrawal in that card's ledger, together with the expense.
    if (cardId) {
      await postCardTransactionOn(tx, {
        cardId,
        direction: "out",
        amount: input.amount,
        kind: "expense",
        title: input.title,
        date: input.spentAt,
        refId: id,
        refLabel: "هزینه: " + input.title,
        method: input.method,
        note: input.note,
      }, actor);
    }
  });

  const row = await db
    .prepare("SELECT * FROM expenses WHERE id = ?")
    .bind(id)
    .first<ExpenseRow>();
  if (!row) throw new Error("هزینه ثبت شد اما بازیابی نشد.");
  return mapExpense(row);
}

export async function deleteExpense(id: string, actor?: Actor): Promise<boolean> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const row = await tx
      .prepare(
        "SELECT title, source_card_id, warehouse_item_id, warehouse_qty FROM expenses WHERE id = ? FOR UPDATE",
      )
      .bind(id)
      .first<{
        title: string;
        source_card_id: string | null;
        warehouse_item_id: string | null;
        warehouse_qty: number | null;
      }>();
    if (!row) return false;
    if (row.source_card_id) {
      await removeCardTransactionOn(tx, row.source_card_id, id, "expense");
    }
    // A deleted purchase leaves the warehouse again, with its own ledger row.
    if (row.warehouse_item_id && Number(row.warehouse_qty ?? 0) > 0) {
      await restorePurchaseStockOn(tx, { expenseId: id, title: row.title }, actor);
    }
    const result = await tx.prepare("DELETE FROM expenses WHERE id = ?").bind(id).run();
    return Number(result.meta.changes ?? 0) > 0;
  });
}

export async function listExpenseCategories(): Promise<string[]> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT name FROM expense_categories ORDER BY sort_order ASC, name ASC")
    .all<{ name: string }>();
  return results.map((row) => row.name);
}

export async function createExpenseCategory(name: string): Promise<boolean> {
  const db = await getDb();
  const clean = name.trim().slice(0, 60);
  if (!clean) return false;

  await db
    .prepare(
      `INSERT INTO expense_categories (id, name, sort_order)
       VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM expense_categories))
       ON CONFLICT(name) DO NOTHING`,
    )
    .bind(crypto.randomUUID(), clean)
    .run();
  return true;
}
