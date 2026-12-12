import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteOrder, updateOrderStatus } from "@/lib/accounting/orders";
import { isOrderStatus } from "@/lib/accounting/validation";
import type { OrderStatus } from "@/lib/accounting/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const access = await guard("orders");
  if (!access.ok) return access.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !isOrderStatus(body.status)) {
    return NextResponse.json({ error: "وضعیت سفارش نامعتبر است." }, { status: 400 });
  }

  const { id } = await params;
  const order = await updateOrderStatus(id, body.status as OrderStatus);
  if (!order) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
  return NextResponse.json({ order });
}

export async function DELETE(_request: Request, { params }: Params) {
  const access = await guard("orders");
  if (!access.ok) return access.response;

  const { id } = await params;
  const removed = await deleteOrder(id);
  if (!removed) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
