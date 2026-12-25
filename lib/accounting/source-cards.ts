import { getDb } from "@/lib/db";
import { TxAbort, type MySqlDatabase } from "@/lib/mysql";
import type { Actor, Permission } from "../permissions";
import type {
  CardDepositInput,
  CardTransaction,
  PaymentDirection,
  PaymentMethod,
  SourceCard,
  SourceCardInput,
} from "./types";
import { todayIso } from "./utils";

/**
 * Source cards («کارت‌های مبدأ») and their ledger («گردش کارت»).
 *
 * A card belongs to one panel user (or to the panel-password owner when
 * `owner_user_id` is NULL) and has its own opening balance. The balance is
 * always the opening balance plus every confirmed ledger row:
 * deposits add, withdrawals subtract. An expense that names a card writes
 * one withdrawal row; a received payment that names a card writes one
 * deposit row. Both happen inside the caller's transaction, together with
 * the expense/payment that caused them.
 *
 * Old rows that only carry the fixed `source_account` code ('perinaz',
 * 'parisa', 'tanakha') are linked to the seeded cards by `note`, so their
 * history shows up in the same ledger without a data migration step
 * writing to production rows.
 */

interface CardRow {
  id: string;
  name: string;
  bank: string;
  card_number: string;
  account_number: string;
  owner_user_id: string | null;
  owner_name: string;
  opening_balance: number;
  is_active: number;
  note: string;
  created_at: string;
  updated_at: string;
}

interface TxRow {
  id: string;
  card_id: string;
  card_name: string;
  direction: PaymentDirection;
  amount: number;
  kind: CardTransaction["kind"];
  title: string;
  tx_date: string;
  ref_id: string;
  ref_label: string;
  method: string;
  note: string;
  created_by_name: string;
  created_at: string;
}

/** Legacy fixed codes seeded as cards; their row text lives in `note`. */
export const LEGACY_CARD_CODES: Record<string, string> = {
  perinaz: "حساب پریناز",
  parisa: "حساب پریسا",
  tanakha: "تنخواه",
};

const PANEL_OWNER_NAME = "مدیر سیستم";

export function maskCardNumber(cardNumber: string): string {
  const digits = (cardNumber ?? "").replace(/\D/g, "");
  if (!digits) return "";
  const last4 = digits.slice(-4);
  return `•••• ${last4}`;
}

function mapCard(row: CardRow, balance: number): SourceCard {
  return {
    id: row.id,
    name: row.name,
    bank: row.bank ?? "",
    cardNumber: row.card_number ?? "",
    cardMasked: maskCardNumber(row.card_number ?? ""),
    accountNumber: row.account_number ?? "",
    ownerUserId: row.owner_user_id ?? "",
    ownerName: row.owner_name || PANEL_OWNER_NAME,
    openingBalance: Number(row.opening_balance ?? 0),
    balance,
    isActive: Number(row.is_active ?? 1) === 1,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTx(row: TxRow): CardTransaction {
  const amount = Number(row.amount);
  return {
    id: row.id,
    cardId: row.card_id,
    cardName: row.card_name ?? "",
    direction: row.direction,
    amount,
    signedAmount: row.direction === "in" ? amount : -amount,
    kind: row.kind,
    title: row.title,
    date: row.tx_date,
    refId: row.ref_id ?? "",
    refLabel: row.ref_label ?? "",
    method: (row.method || "") as PaymentMethod | "",
    note: row.note ?? "",
    createdByName: row.created_by_name ?? "",
    createdAt: row.created_at,
  };
}

/** Balance of one card on a handle: opening balance + ledger − nothing else. */
async function balanceOn(db: MySqlDatabase, card: CardRow): Promise<number> {
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END), 0) AS net
         FROM card_transactions WHERE card_id = ?`,
    )
    .bind(card.id)
    .first<{ net: number }>();
  return Number(card.opening_balance ?? 0) + Number(row?.net ?? 0);
}

const SELECT_CARDS = `
  SELECT * FROM source_cards`;

/** All cards with their live balance, oldest definition first. */
export async function listSourceCards(): Promise<SourceCard[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(`${SELECT_CARDS} ORDER BY created_at ASC, name ASC`)
    .all<CardRow>();
  const cards: SourceCard[] = [];
  for (const row of results) cards.push(mapCard(row, await balanceOn(db, row)));
  return cards;
}

/** Active cards only; used to fill the «کارت مبدأ» selects. */
export async function listActiveSourceCards(): Promise<SourceCard[]> {
  return (await listSourceCards()).filter((card) => card.isActive);
}

export async function getSourceCard(id: string): Promise<SourceCard | null> {
  if (!id) return null;
  const db = await getDb();
  const row = await db
    .prepare(`${SELECT_CARDS} WHERE id = ?`)
    .bind(id)
    .first<CardRow>();
  return row ? mapCard(row, await balanceOn(db, row)) : null;
}

/** Card row locked FOR UPDATE; the caller must be inside a transaction. */
export async function lockSourceCardOn(
  db: MySqlDatabase,
  id: string,
): Promise<CardRow | null> {
  const row = await db
    .prepare(`${SELECT_CARDS} WHERE id = ? FOR UPDATE`)
    .bind(id)
    .first<CardRow>();
  return row ?? null;
}

export type CardMutation =
  | { ok: true; card: SourceCard }
  | { ok: false; error: string; status: number };

/** Resolves the owner snapshot for a card write. */
async function ownerSnapshot(
  db: MySqlDatabase,
  ownerUserId: string,
): Promise<{ ownerUserId: string | null; ownerName: string } | null> {
  if (!ownerUserId) return { ownerUserId: null, ownerName: PANEL_OWNER_NAME };
  const row = await db
    .prepare("SELECT id, name FROM admin_users WHERE id = ?")
    .bind(ownerUserId)
    .first<{ id: string; name: string }>();
  if (!row) return null;
  return { ownerUserId: row.id, ownerName: row.name };
}

export async function createSourceCard(
  input: SourceCardInput,
  actor?: Actor,
): Promise<CardMutation> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const owner = await ownerSnapshot(tx, input.ownerUserId);
    if (!owner) {
      throw new TxAbort<CardMutation>({
        ok: false,
        error: "کاربر مالک این کارت پیدا نشد.",
        status: 400,
      });
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await tx
      .prepare(
        `INSERT INTO source_cards
           (id, name, bank, card_number, account_number, owner_user_id, owner_name, opening_balance,
            is_active, note, created_by, created_by_name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        input.name,
        input.bank,
        input.cardNumber,
        input.accountNumber,
        owner.ownerUserId,
        owner.ownerName,
        input.openingBalance,
        input.isActive ? 1 : 0,
        input.note,
        actor?.id ?? "",
        actor?.name ?? "",
        now,
        now,
      )
      .run();

    const row = await tx
      .prepare(`${SELECT_CARDS} WHERE id = ?`)
      .bind(id)
      .first<CardRow>();
    if (!row) {
      throw new TxAbort<CardMutation>({
        ok: false,
        error: "کارت ثبت شد اما بازیابی نشد.",
        status: 500,
      });
    }
    return { ok: true, card: mapCard(row, await balanceOn(tx, row)) } satisfies CardMutation;
  });
}

export async function updateSourceCard(
  id: string,
  input: SourceCardInput,
  actor?: Actor,
): Promise<CardMutation> {
  const db = await getDb();
  return db.withTransaction(async (tx) => {
    const existing = await lockSourceCardOn(tx, id);
    if (!existing) {
      throw new TxAbort<CardMutation>({
        ok: false,
        error: "کارت پیدا نشد.",
        status: 404,
      });
    }
    const owner = await ownerSnapshot(tx, input.ownerUserId);
    if (!owner) {
      throw new TxAbort<CardMutation>({
        ok: false,
        error: "کاربر مالک این کارت پیدا نشد.",
        status: 400,
      });
    }
    await tx
      .prepare(
        `UPDATE source_cards
            SET name = ?, bank = ?, card_number = ?, account_number = ?, owner_user_id = ?,
                owner_name = ?, opening_balance = ?, is_active = ?, note = ?,
                updated_at = ?
          WHERE id = ?`,
      )
      .bind(
        input.name,
        input.bank,
        input.cardNumber,
        input.accountNumber,
        owner.ownerUserId,
        owner.ownerName,
        input.openingBalance,
        input.isActive ? 1 : 0,
        input.note,
        new Date().toISOString(),
        id,
      )
      .run();

    const row = await tx
      .prepare(`${SELECT_CARDS} WHERE id = ?`)
      .bind(id)
      .first<CardRow>();
    if (!row) {
      throw new TxAbort<CardMutation>({
        ok: false,
        error: "ویرایش کارت ناموفق بود.",
        status: 500,
      });
    }
    return { ok: true, card: mapCard(row, await balanceOn(tx, row)) } satisfies CardMutation;
  });
}

export interface CardTxInput {
  cardId: string;
  direction: PaymentDirection;
  amount: number;
  kind: CardTransaction["kind"];
  title: string;
  date: string;
  refId: string;
  refLabel: string;
  method: PaymentMethod | "";
  note: string;
}

/**
 * Writes one ledger row for a card, inside the caller's transaction.
 * The card row is locked FOR UPDATE first, so two movements cannot race.
 * Idempotent for linked records: (card_id, ref_id, kind) is unique when
 * `refId` is set, so a retried request cannot double-post.
 */
export async function postCardTransactionOn(
  db: MySqlDatabase,
  input: CardTxInput,
  actor?: Actor,
): Promise<CardMutation> {
  const card = await lockSourceCardOn(db, input.cardId);
  if (!card) {
    throw new TxAbort<CardMutation>({
      ok: false,
      error: "کارت مبدا پیدا نشد.",
      status: 404,
    });
  }
  if (!card.is_active && input.kind !== "opening") {
    throw new TxAbort<CardMutation>({
      ok: false,
      error: "این کارت غیرفعال است و نمی‌توان برای آن تراکنش ثبت کرد.",
      status: 409,
    });
  }

  if (input.refId) {
    const exists = await db
      .prepare(
        "SELECT id FROM card_transactions WHERE card_id = ? AND ref_id = ? AND kind = ?",
      )
      .bind(input.cardId, input.refId, input.kind)
      .first<{ id: string }>();
    // Already posted (a retried request, or a caller that ran twice):
    // return success WITHOUT TxAbort, so the caller's transaction commits
    // normally and the expense/payment that triggered this is not lost.
    if (exists) return { ok: true, card: mapCard(card, await balanceOn(db, card)) };
  }

  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO card_transactions
         (id, card_id, card_name, direction, amount, kind, title, tx_date,
          ref_id, ref_label, method, note, created_by, created_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      card.id,
      card.name,
      input.direction,
      input.amount,
      input.kind,
      input.title,
      input.date || todayIso(),
      input.refId,
      input.refLabel,
      input.method,
      input.note,
      actor?.id ?? "",
      actor?.name ?? "",
      now,
    )
    .run();

  return { ok: true, card: mapCard(card, await balanceOn(db, card)) } satisfies CardMutation;
}

  /** Manual deposit (واریز دستی) for one card. */
export async function createCardDeposit(
  input: CardDepositInput,
  actor?: Actor,
): Promise<CardMutation> {
  const db = await getDb();
  // `ref_id` is part of the ledger UNIQUE key for linked rows, but manual
  // rows have no link. Give each manual deposit its own ref (its row id)
  // so two deposits to the same card can't collide on the empty ref.
  const refId = crypto.randomUUID();
  return db.withTransaction((tx) =>
    postCardTransactionOn(
      tx,
      {
        cardId: input.cardId,
        direction: "in",
        amount: input.amount,
        kind: "manual",
        title: input.title || "واریز دستی به کارت",
        date: input.date,
        refId,
        refLabel: "",
        method: input.method,
        note: input.note,
      },
      actor,
    ),
  );
}


/**
 * Removes the automatic ledger row of one linked record.
 * Used when that expense/payment is deleted: the balance is restored by
 * removing the row, inside the same transaction as the delete.
 */
export async function removeCardTransactionOn(
  db: MySqlDatabase,
  cardId: string,
  refId: string,
  kind: CardTransaction["kind"],
): Promise<void> {
  if (!cardId || !refId) return;
  await db
    .prepare("DELETE FROM card_transactions WHERE card_id = ? AND ref_id = ? AND kind = ?")
    .bind(cardId, refId, kind)
    .run();
}

export interface CardLedgerFilters {
  cardId?: string;
  from?: string;
  to?: string;
  direction?: PaymentDirection;
  limit?: number;
}

/**
 * Ledger rows of one card (or of all cards), newest first.
 * Legacy expense rows that only carry a fixed source code join their
 * seeded card by name, so old withdrawals appear here too.
 */
export async function listCardTransactions(
  filters: CardLedgerFilters = {},
): Promise<CardTransaction[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.cardId) {
    where.push("ct.card_id = ?");
    params.push(filters.cardId);
  }
  if (filters.direction) {
    where.push("ct.direction = ?");
    params.push(filters.direction);
  }
  if (filters.from) {
    where.push("ct.tx_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    where.push("ct.tx_date <= ?");
    params.push(filters.to);
  }

  let sql = `
    SELECT ct.* FROM card_transactions ct`;
  if (where.length > 0) sql += ` WHERE ${where.join(" AND ")}`;
  sql += " ORDER BY ct.tx_date DESC, ct.created_at DESC";

  const limit = filters.limit && filters.limit > 0
    ? Math.min(Math.floor(filters.limit), 10000)
    : 500;

  const { results } = await db
    .prepare(`${sql} LIMIT ?`)
    .bind(...params, limit)
    .all<TxRow>();
  const rows = results.map(mapTx);

  // Legacy fixed-code expenses that predate defined cards. They are
  // withdrawals, so they belong under the «برداشت» filter as well.
  if (filters.cardId && filters.direction !== "in") {
    const card = await getSourceCard(filters.cardId).catch(() => null);
    const legacy = card?.note ? Object.keys(LEGACY_CARD_CODES).find((k) => LEGACY_CARD_CODES[k] === card.name) ?? null : null;
    if (legacy) {
      const legacyWhere: string[] = ["e.source_account = ?", "e.source_card_id IS NULL"];
      const legacyParams: (string | number)[] = [legacy];
      if (filters.from) { legacyWhere.push("e.spent_at >= ?"); legacyParams.push(filters.from); }
      if (filters.to) { legacyWhere.push("e.spent_at <= ?"); legacyParams.push(filters.to); }
      const { results: legacyRows } = await db
        .prepare(
          `SELECT e.id, e.title, e.amount, e.spent_at, e.method, e.note, e.created_by_name, e.created_at
             FROM expenses e WHERE ${legacyWhere.join(" AND ")}
            ORDER BY e.spent_at DESC, e.created_at DESC LIMIT ?`,
        )
        .bind(...legacyParams, limit)
        .all<{
          id: string; title: string; amount: number; spent_at: string;
          method: string; note: string; created_by_name: string; created_at: string;
        }>();
      for (const row of legacyRows) {
        rows.push({
          id: `legacy-${row.id}`,
          cardId: filters.cardId,
          cardName: card!.name,
          direction: "out",
          amount: Number(row.amount),
          signedAmount: -Number(row.amount),
          kind: "expense",
          title: row.title,
          date: row.spent_at,
          refId: row.id,
          refLabel: "هزینهٔ قدیمی",
          method: (row.method || "") as PaymentMethod | "",
          note: row.note ?? "",
          createdByName: row.created_by_name ?? "",
          createdAt: row.created_at,
        });
      }
      rows.sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
    }
  }

  return rows;
}

/** Totals for one card over the whole ledger (deposits, withdrawals, net). */
export async function cardTotals(cardId: string): Promise<{
  deposits: number;
  withdrawals: number;
  count: number;
}> {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN direction = 'in' THEN amount ELSE 0 END), 0) AS deposits,
         COALESCE(SUM(CASE WHEN direction = 'out' THEN amount ELSE 0 END), 0) AS withdrawals,
         COUNT(*) AS count
         FROM card_transactions WHERE card_id = ?`,
    )
    .bind(cardId)
    .first<{ deposits: number; withdrawals: number; count: number }>();
  return {
    deposits: Number(row?.deposits ?? 0),
    withdrawals: Number(row?.withdrawals ?? 0),
    count: Number(row?.count ?? 0),
  };
}

/** Which cards a session may see: owner sees all; staff see their own + unowned. */
export function visibleCardIds(
  cards: SourceCard[],
  session: { userId: string | null; role: string; permissions: Permission[] },
): SourceCard[] {
  if (session.role === "owner" || !session.userId) return cards;
  return cards.filter((card) => !card.ownerUserId || card.ownerUserId === session.userId);
}
