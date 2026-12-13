import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import { createPayment, deletePayment, listPayments } from "@/lib/accounting/payments";
import { validatePaymentInput } from "@/lib/accounting/validation";
import { clampLimit } from "@/lib/sql-safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await guard("payments");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const direction = params.get("direction");

  return NextResponse.json(
    {
      payments: await listPayments({
        direction: direction === "in" || direction === "out" ? direction : undefined,
        invoiceId: params.get("invoiceId") ?? undefined,
        from: params.get("from") ?? undefined,
        to: params.get("to") ?? undefined,
        limit: clampLimit(params.get("limit"), 0, 5000) || undefined,
      }),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const access = await guard("payments");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validatePaymentInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createPayment(parsed.value, actorOf(access.session));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ payment: result.payment }, { status: 201 });
  } catch (error) {
    console.error("createPayment failed", error);
    return NextResponse.json({ error: "ثبت پرداخت ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const access = await guard("payments");
  if (!access.ok) return access.response;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسهٔ پرداخت لازم است." }, { status: 400 });

  const removed = await deletePayment(id);
  if (!removed) return NextResponse.json({ error: "پرداخت پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
