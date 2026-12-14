import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  cardTotals,
  createCardDeposit,
  createSourceCard,
  listCardTransactions,
  listSourceCards,
  updateSourceCard,
  visibleCardIds,
} from "@/lib/accounting/source-cards";
import {
  validateCardDepositInput,
  validateSourceCardInput,
} from "@/lib/accounting/validation";
import type { PaymentDirection } from "@/lib/accounting/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function GET(request: Request) {
  const access = await guard("cards");
  if (!access.ok) return access.response;

  const cards = visibleCardIds(await listSourceCards(), access.session);
  const cardIds = new Set(cards.map((card) => card.id));
  const totals = new Map<string, Awaited<ReturnType<typeof cardTotals>>>();
  for (const card of cards) totals.set(card.id, await cardTotals(card.id));
  return json({
    cards: cards.map((card) => ({ ...card, totals: totals.get(card.id) })),
  });
}

export async function POST(request: Request) {
  const access = await guard("cards");
  if (!access.ok) return access.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "داده‌های ارسالی معتبر نیست." }, 400);

  // Manual deposit (واریز دستی) to a card.
  if (body.kind === "deposit") {
    const parsed = validateCardDepositInput(body);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const result = await createCardDeposit(parsed.value, actorOf(access.session));
    if (!result.ok) return json({ error: result.error }, result.status);
    return json({ card: result.card }, 201);
  }

  // Define a new source card.
  const parsed = validateSourceCardInput(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const result = await createSourceCard(parsed.value, actorOf(access.session));
  if (!result.ok) return json({ error: result.error }, result.status);
  return json({ card: result.card }, 201);
}

export async function PATCH(request: Request) {
  const access = await guard("cards");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (!id) return json({ error: "شناسهٔ کارت لازم است." }, 400);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "داده‌های ارسالی معتبر نیست." }, 400);

  const parsed = validateSourceCardInput(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const result = await updateSourceCard(id, parsed.value, actorOf(access.session));
  if (!result.ok) return json({ error: result.error }, result.status);
  return json({ card: result.card });
}

export async function DELETE(request: Request) {
  const access = await guard("cards");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (!id) return json({ error: "شناسهٔ گردش لازم است." }, 400);
  const cardId = params.get("cardId") ?? "";

  const db = await getDb();
  const deleted = await db.withTransaction(async (tx) => {
    const row = await tx
      .prepare(
        "SELECT direction, kind, ref_id, card_id FROM card_transactions WHERE id = ? FOR UPDATE",
      )
      .bind(id)
      .first<{ direction: PaymentDirection; kind: string; ref_id: string; card_id: string }>();
    if (!row) return { ok: false as const, error: "ردیف گردش پیدا نشد.", status: 404 };
    if (row.kind === "expense" || row.kind === "payment") {
      return {
        ok: false as const,
        error: "این گردش از روی هزینه یا پرداخت ساخته شده و از اینجا حذف نمی‌شود؛ آن را از بخش مربوط حذف کنید.",
        status: 409,
      };
    }
    await tx
      .prepare("DELETE FROM card_transactions WHERE id = ?")
      .bind(id)
      .run();
    return { ok: true as const };
  });
  if (!deleted.ok) return json({ error: deleted.error }, deleted.status);
  return json({ ok: true, cardId, transactionId: id });
}
