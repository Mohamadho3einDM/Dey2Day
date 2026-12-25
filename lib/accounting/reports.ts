import { getDb } from "@/lib/db";
import type {
  AccountingOverview,
  CashflowRow,
  DailySalesRow,
  DebtorRow,
  ExpenseBreakdownRow,
  MonthlySalesRow,
  NetIncomeGroup,
  NetIncomeReport,
  NetIncomeRow,
  ProductSalesRow,
} from "./types";
import { addDaysIso, todayIso } from "./utils";

const SOLD_STATUSES = "('registered', 'issued', 'delivered', 'debt', 'settled')";
/** Invoices that are still on their way to the customer. */
const OPEN_DELIVERY_STATUSES = "('registered', 'issued', 'debt')";

async function scalar(sql: string, ...params: (string | number)[]): Promise<number> {
  const db = await getDb();
  const row = await db
    .prepare(sql)
    .bind(...params)
    .first<{ value: number | null }>();
  return Number(row?.value ?? 0);
}

/** Headline numbers for the accounting dashboard. */
export async function getOverview(): Promise<AccountingOverview> {
  const today = todayIso();
  const monthStart = `${today.slice(0, 7)}-01`;

  const [
    todaySales,
    todaySalesCount,
    todayExpenses,
    todayOrders,
    monthSales,
    monthExpenses,
    receivables,
    cashIn,
    cashOut,
    customerCount,
    openOrders,
  ] = await Promise.all([
    scalar(
      `SELECT COALESCE(SUM(total), 0) AS value FROM invoices
        WHERE issue_date = ? AND status IN ${SOLD_STATUSES}`,
      today,
    ),
    scalar(
      `SELECT COUNT(*) AS value FROM invoices
        WHERE issue_date = ? AND status IN ${SOLD_STATUSES}`,
      today,
    ),
    scalar(
      "SELECT COALESCE(SUM(amount), 0) AS value FROM expenses WHERE spent_at = ?",
      today,
    ),
    scalar(
      `SELECT COUNT(*) AS value FROM invoices
        WHERE delivery_date = ? AND status IN ${OPEN_DELIVERY_STATUSES}`,
      today,
    ),
    scalar(
      `SELECT COALESCE(SUM(total), 0) AS value FROM invoices
        WHERE issue_date >= ? AND status IN ${SOLD_STATUSES}`,
      monthStart,
    ),
    scalar(
      "SELECT COALESCE(SUM(amount), 0) AS value FROM expenses WHERE spent_at >= ?",
      monthStart,
    ),
    scalar(
      `SELECT COALESCE(SUM(i.total - COALESCE((
                 SELECT SUM(p.amount) FROM payments p
                  WHERE p.invoice_id = i.id AND p.direction = 'in'
               ), 0)), 0) AS value
         FROM invoices i WHERE i.status IN ${SOLD_STATUSES}`,
    ),
    scalar(
      `SELECT COALESCE(SUM(amount), 0) AS value FROM payments
        WHERE direction = 'in' AND paid_at = ?`,
      today,
    ),
    scalar(
      `SELECT COALESCE(SUM(amount), 0) AS value FROM payments
        WHERE direction = 'out' AND paid_at = ?`,
      today,
    ),
    scalar("SELECT COUNT(*) AS value FROM customers"),
    scalar(
      `SELECT COUNT(*) AS value FROM invoices
        WHERE status IN ${OPEN_DELIVERY_STATUSES}`,
    ),
  ]);

  return {
    todaySales,
    todaySalesCount,
    todayExpenses,
    todayOrders,
    monthSales,
    monthExpenses,
    monthProfit: monthSales - monthExpenses,
    receivables,
    cashIn,
    cashOut,
    customerCount,
    openOrders,
  };
}

/**
 * One day's money for the last `days` days, oldest first, gaps filled with
 * zero: sales, money in, money out and purchases (expenses).
 */
export async function getDailySales(days = 14): Promise<DailySalesRow[]> {
  const db = await getDb();
  const today = todayIso();
  const from = addDaysIso(today, -(days - 1));

  const [{ results: sales }, { results: cash }, { results: expenses }] =
    await Promise.all([
      db
        .prepare(
          `SELECT issue_date AS date, SUM(total) AS total, COUNT(*) AS count
             FROM invoices
            WHERE issue_date >= ? AND status IN ${SOLD_STATUSES}
            GROUP BY issue_date`,
        )
        .bind(from)
        .all<{ date: string; total: number; count: number }>(),
      db
        .prepare(
          `SELECT paid_at AS date, direction, SUM(amount) AS total
             FROM payments
            WHERE paid_at >= ?
            GROUP BY paid_at, direction`,
        )
        .bind(from)
        .all<{ date: string; direction: string; total: number }>(),
      db
        .prepare(
          `SELECT spent_at AS date, SUM(amount) AS total
             FROM expenses
            WHERE spent_at >= ?
            GROUP BY spent_at`,
        )
        .bind(from)
        .all<{ date: string; total: number }>(),
    ]);

  const bySale = new Map(sales.map((row) => [row.date, row]));
  const income = new Map<string, number>();
  const paidOut = new Map<string, number>();
  for (const row of cash) {
    const map = row.direction === "in" ? income : paidOut;
    map.set(row.date, (map.get(row.date) ?? 0) + Number(row.total));
  }
  const purchases = new Map(expenses.map((row) => [row.date, Number(row.total)]));

  const rows: DailySalesRow[] = [];
  for (let index = 0; index < days; index += 1) {
    const date = addDaysIso(from, index);
    const found = bySale.get(date);
    const bought = purchases.get(date) ?? 0;
    rows.push({
      date,
      total: Number(found?.total ?? 0),
      count: Number(found?.count ?? 0),
      income: income.get(date) ?? 0,
      outcome: (paidOut.get(date) ?? 0) + bought,
      purchases: bought,
    });
  }
  return rows;
}

/** Sales per month for the last `months` months, oldest first. */
export async function getMonthlySales(months = 6): Promise<MonthlySalesRow[]> {
  const db = await getDb();
  const today = todayIso();
  const { results } = await db
    .prepare(
      `SELECT substr(issue_date, 1, 7) AS month, SUM(total) AS total, COUNT(*) AS count
         FROM invoices
        WHERE status IN ${SOLD_STATUSES}
        GROUP BY month`,
    )
    .all<{ month: string; total: number; count: number }>();

  const byMonth = new Map(results.map((row) => [row.month, row]));
  const rows: MonthlySalesRow[] = [];
  const [year, month] = today.split("-").map(Number);

  for (let index = months - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    const key = date.toISOString().slice(0, 7);
    const found = byMonth.get(key);
    rows.push({
      month: key,
      total: Number(found?.total ?? 0),
      count: Number(found?.count ?? 0),
    });
  }
  return rows;
}

export async function getProductSales(limit = 10): Promise<ProductSalesRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT ii.title AS title, SUM(ii.quantity) AS quantity, SUM(ii.line_total) AS total
         FROM invoice_items ii
         JOIN invoices i ON i.id = ii.invoice_id
        WHERE i.status IN ${SOLD_STATUSES}
        GROUP BY ii.title
        ORDER BY total DESC
        LIMIT ?`,
    )
    .bind(limit)
    .all<{ title: string; quantity: number; total: number }>();

  return results.map((row) => ({
    title: row.title,
    quantity: Number(row.quantity),
    total: Number(row.total),
  }));
}

/**
 * Customers with an open balance — debtors first (largest), then creditors.
 * A negative balance means the customer paid more than their invoices.
 */
export async function getDebtors(): Promise<DebtorRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT c.id, c.code, c.name, c.phone,
              COALESCE(billed.total, 0) - COALESCE(net.total, 0) AS balance
         FROM customers c
         LEFT JOIN (
           SELECT customer_id, SUM(total) AS total FROM invoices
            WHERE status IN ${SOLD_STATUSES} GROUP BY customer_id
         ) billed ON billed.customer_id = c.id
         LEFT JOIN (
           SELECT customer_id,
                  SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END) AS total
             FROM payments GROUP BY customer_id
         ) net ON net.customer_id = c.id
        WHERE COALESCE(billed.total, 0) - COALESCE(net.total, 0) <> 0
        ORDER BY balance DESC`,
    )
    .all<{ id: string; code: string; name: string; phone: string; balance: number }>();

  return results.map((row) => ({
    id: row.id,
    code: row.code ?? "",
    name: row.name,
    phone: row.phone,
    balance: Number(row.balance),
  }));
}

export async function getExpenseBreakdown(
  from: string,
  to: string,
): Promise<ExpenseBreakdownRow[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT category, SUM(amount) AS total FROM expenses
        WHERE spent_at BETWEEN ? AND ?
        GROUP BY category ORDER BY total DESC`,
    )
    .bind(from, to)
    .all<{ category: string; total: number }>();

  return results.map((row) => ({ category: row.category, total: Number(row.total) }));
}

/** Money that came in and went out, per month. */
export async function getCashflow(months = 6): Promise<CashflowRow[]> {
  const db = await getDb();
  const [{ results: payments }, { results: expenses }] = await Promise.all([
    db
      .prepare(
        `SELECT substr(paid_at, 1, 7) AS month, direction, SUM(amount) AS total
           FROM payments GROUP BY month, direction`,
      )
      .all<{ month: string; direction: string; total: number }>(),
    db
      .prepare(
        `SELECT substr(spent_at, 1, 7) AS month, SUM(amount) AS total
           FROM expenses GROUP BY month`,
      )
      .all<{ month: string; total: number }>(),
  ]);

  const income = new Map<string, number>();
  const outcome = new Map<string, number>();
  for (const row of payments) {
    const key = row.month;
    if (row.direction === "in") income.set(key, (income.get(key) ?? 0) + Number(row.total));
    else outcome.set(key, (outcome.get(key) ?? 0) + Number(row.total));
  }
  for (const row of expenses) {
    outcome.set(row.month, (outcome.get(row.month) ?? 0) + Number(row.total));
  }

  const today = todayIso();
  const [year, month] = today.split("-").map(Number);
  const rows: CashflowRow[] = [];
  for (let index = months - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    const key = date.toISOString().slice(0, 7);
    rows.push({
      month: key,
      income: income.get(key) ?? 0,
      outcome: outcome.get(key) ?? 0,
    });
  }
  return rows;
}

/** Saturday-based week start for an ISO date. */
export function weekStartOf(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  // getUTCDay: Sunday 0 … Saturday 6; the week starts on Saturday.
  const offset = (date.getUTCDay() + 1) % 7;
  return addDaysIso(iso, -offset);
}

function bucketKey(iso: string, group: NetIncomeGroup): string {
  if (group === "month") return `${iso.slice(0, 7)}-01`;
  if (group === "week") return weekStartOf(iso);
  return iso;
}

/**
 * Net-income report for a date range.
 *
 * Gross income (درآمد ناخالص) is the money received from customers
 * (payments with direction 'in'). Net income (درآمد خالص) subtracts the
 * recorded expenses and the money paid out (payments with direction 'out').
 * Rows are grouped by day, week (Saturday start) or month, oldest first.
 */
export async function getNetIncomeReport(
  from: string,
  to: string,
  group: NetIncomeGroup = "day",
): Promise<NetIncomeReport> {
  const db = await getDb();
  const [{ results: payments }, { results: expenses }] = await Promise.all([
    db
      .prepare(
        `SELECT paid_at AS date, direction, SUM(amount) AS total
           FROM payments
          WHERE paid_at >= ? AND paid_at <= ?
          GROUP BY paid_at, direction`,
      )
      .bind(from, to)
      .all<{ date: string; direction: string; total: number }>(),
    db
      .prepare(
        `SELECT spent_at AS date, SUM(amount) AS total
           FROM expenses
          WHERE spent_at >= ? AND spent_at <= ?
          GROUP BY spent_at`,
      )
      .bind(from, to)
      .all<{ date: string; total: number }>(),
  ]);

  const buckets = new Map<string, NetIncomeRow>();
  const touch = (key: string): NetIncomeRow => {
    const found = buckets.get(key);
    if (found) return found;
    const row: NetIncomeRow = { key, receipts: 0, expenses: 0, paymentsOut: 0, net: 0 };
    buckets.set(key, row);
    return row;
  };

  for (const row of payments) {
    const bucket = touch(bucketKey(row.date, group));
    if (row.direction === "in") bucket.receipts += Number(row.total);
    else bucket.paymentsOut += Number(row.total);
  }
  for (const row of expenses) {
    touch(bucketKey(row.date, group)).expenses += Number(row.total);
  }

  const rows = [...buckets.values()]
    .map((row) => ({
      ...row,
      net: row.receipts - row.expenses - row.paymentsOut,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));

  const receipts = rows.reduce((sum, row) => sum + row.receipts, 0);
  const expenseTotal = rows.reduce((sum, row) => sum + row.expenses, 0);
  const paymentsOut = rows.reduce((sum, row) => sum + row.paymentsOut, 0);

  return {
    from,
    to,
    group,
    receipts,
    expenses: expenseTotal,
    paymentsOut,
    net: receipts - expenseTotal - paymentsOut,
    rows,
  };
}

/** Jalali label for a YYYY-MM key, e.g. «آذر ۱۴۰۵». */
export function monthLabel(key: string): string {
  const date = new Date(`${key}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat("fa-IR", { month: "long", year: "numeric" }).format(date);
}
