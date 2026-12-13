import { getDb } from "@/lib/db";
import type { Actor } from "../permissions";
import { escapeLike } from "../sql-safety";
import type { Expense, ExpenseInput } from "./types";

interface ExpenseRow {
  id: string;
  title: string;
  category: string;
  amount: number;
  quantity: number;
  spent_at: string;
  method: "cash" | "card" | "transfer" | "cheque" | "other";
  source_account: string;
  cheque_number: string;
  cheque_bank: string;
  cheque_owner: string;
  cheque_national_id: string;
  cheque_date: string;
  transfer_card_to: string;
  attachment_url: string;
  attachment_name: string;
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
    spentAt: row.spent_at,
    method: row.method,
    sourceAccount: (row.source_account ?? "") as Expense["sourceAccount"],
    chequeNumber: row.cheque_number ?? "",
    chequeBank: row.cheque_bank ?? "",
    chequeOwner: row.cheque_owner ?? "",
    chequeNationalId: row.cheque_national_id ?? "",
    chequeDate: row.cheque_date ?? "",
    transferCardTo: row.transfer_card_to ?? "",
    attachmentUrl: row.attachment_url ?? "",
    attachmentName: row.attachment_name ?? "",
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

export async function createExpense(
  input: ExpenseInput,
  actor?: Actor,
): Promise<Expense> {
  const db = await getDb();
  const id = crypto.randomUUID();

  await db
    .prepare(
      `INSERT INTO expenses
         (id, title, category, amount, quantity, spent_at, method, source_account,
          cheque_number, cheque_bank, cheque_owner, cheque_national_id, cheque_date,
          transfer_card_to, attachment_url, attachment_name, note,
          created_by, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.title,
      input.category,
      input.amount,
      input.quantity,
      input.spentAt,
      input.method,
      input.sourceAccount,
      input.chequeNumber,
      input.chequeBank,
      input.chequeOwner,
      input.chequeNationalId,
      input.chequeDate,
      input.transferCardTo,
      input.attachmentUrl,
      input.attachmentName,
      input.note,
      actor?.id ?? "",
      actor?.name ?? "",
      new Date().toISOString(),
    )
    .run();

  const row = await db
    .prepare("SELECT * FROM expenses WHERE id = ?")
    .bind(id)
    .first<ExpenseRow>();
  if (!row) throw new Error("هزینه ثبت شد اما بازیابی نشد.");
  return mapExpense(row);
}

export async function deleteExpense(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.prepare("DELETE FROM expenses WHERE id = ?").bind(id).run();
  return Number(result.meta.changes ?? 0) > 0;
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
