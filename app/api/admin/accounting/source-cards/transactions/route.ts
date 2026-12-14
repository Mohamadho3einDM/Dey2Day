import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import {
  listCardTransactions,
  listSourceCards,
  visibleCardIds,
} from "@/lib/accounting/source-cards";
import type { PaymentDirection } from "@/lib/accounting/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Ledger rows for one card (واریز/برداشت), newest first. */
export async function GET(request: Request) {
  const access = await guard("cards");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const cardId = params.get("cardId") ?? "";
  const directionParam = params.get("direction");
  const direction: PaymentDirection | undefined =
    directionParam === "in" || directionParam === "out" ? directionParam : undefined;

  const cards = visibleCardIds(await listSourceCards(), access.session);
  const card = cards.find((item) => item.id === cardId);
  if (!cardId || !card) {
    return NextResponse.json(
      { error: "کارت پیدا نشد." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }

  const transactions = await listCardTransactions({
    cardId,
    direction,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    limit: 2000,
  });

  return NextResponse.json(
    { card, transactions },
    { headers: { "cache-control": "no-store" } },
  );
}
