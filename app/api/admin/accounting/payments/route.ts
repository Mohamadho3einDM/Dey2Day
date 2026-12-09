import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createPayment, deletePayment, listPayments } from "@/lib/accounting/payments";
import { validatePaymentInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const direction = params.get("direction");

  return NextResponse.json(
    {
      payments: await listPayments({
        direction: direction === "in" || direction === "out" ? direction : undefined,
        invoiceId: params.get("invoiceId") ?? undefined,
        from: params.get("from") ?? undefined,
        to: params.get("to") ?? undefined,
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
  const parsed = validatePaymentInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createPayment(parsed.value);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ payment: result.payment }, { status: 201 });
  } catch (error) {
    console.error("createPayment failed", error);
    return NextResponse.json({ error: "ثبت پرداخت ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسهٔ پرداخت لازم است." }, { status: 400 });

  const removed = await deletePayment(id);
  if (!removed) return NextResponse.json({ error: "پرداخت پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
