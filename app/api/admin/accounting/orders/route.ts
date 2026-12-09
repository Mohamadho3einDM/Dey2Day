import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createOrder, listOrders } from "@/lib/accounting/orders";
import { validateOrderInput } from "@/lib/accounting/validation";
import type { OrderStatus } from "@/lib/accounting/types";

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
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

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
        limit: Number(params.get("limit") ?? 0) || undefined,
      }),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = validateOrderInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const order = await createOrder(parsed.value);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("createOrder failed", error);
    return NextResponse.json({ error: "ثبت سفارش ناموفق بود." }, { status: 500 });
  }
}
