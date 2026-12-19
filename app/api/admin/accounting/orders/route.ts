import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import { createOrder, listOrders } from "@/lib/accounting/orders";
import { validateOrderInput } from "@/lib/accounting/validation";
import { TxAbort } from "@/lib/mysql";
import type { OrderStatus } from "@/lib/accounting/types";
import { clampLimit } from "@/lib/sql-safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = new Set([
  "all",
  "open",
  "registered",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "settled",
  "canceled",
]);

export async function GET(request: Request) {
  const access = await guard("orders");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const rawStatus = params.get("status") ?? "all";
  const status = (STATUSES.has(rawStatus) ? rawStatus : "all") as OrderStatus | "all" | "open";

  return NextResponse.json(
    {
      orders: await listOrders({
        status,
        from: params.get("from") ?? undefined,
        to: params.get("to") ?? undefined,
        q: params.get("q") ?? undefined,
        limit: clampLimit(params.get("limit"), 0, 5000) || undefined,
      }),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const access = await guard("orders");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validateOrderInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createOrder(parsed.value, actorOf(access.session));
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ order: result.order }, { status: 201 });
  } catch (error) {
    if (error instanceof TxAbort) {
      const value = error.value as { ok?: boolean; error?: string; status?: number };
      if (value?.error) {
        return NextResponse.json({ error: value.error }, { status: value.status ?? 400 });
      }
    }
    console.error("createOrder failed", error);
    return NextResponse.json({ error: "ثبت سفارش ناموفق بود." }, { status: 500 });
  }
}
