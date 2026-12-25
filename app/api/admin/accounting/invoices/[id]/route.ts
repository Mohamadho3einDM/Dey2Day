import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import {
  cancelInvoice,
  deleteInvoice,
  getInvoice,
  updateDraftInvoice,
  updateInvoiceStatus,
} from "@/lib/accounting/invoices";
import { isInvoiceStatus, validateInvoiceInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const { id } = await params;
  const invoice = await getInvoice(id);
  if (!invoice) return NextResponse.json({ error: "فاکتور پیدا نشد." }, { status: 404 });
  return NextResponse.json({ invoice });
}

export async function PATCH(request: Request, { params }: Params) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });

  if (body.action === "cancel") {
    const invoice = await cancelInvoice(id, actorOf(access.session));
    if (!invoice) return NextResponse.json({ error: "فاکتور پیدا نشد." }, { status: 404 });
    return NextResponse.json({ invoice });
  }

  if (body.action === "status") {
    if (!isInvoiceStatus(body.status)) {
      return NextResponse.json({ error: "وضعیت فاکتور نامعتبر است." }, { status: 400 });
    }
    const result = await updateInvoiceStatus(id, body.status, actorOf(access.session));
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ invoice: result.invoice });
  }

  const parsed = validateInvoiceInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const result = await updateDraftInvoice(id, parsed.value, actorOf(access.session));
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ invoice: result.invoice });
}

export async function DELETE(_request: Request, { params }: Params) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const { id } = await params;
  const removed = await deleteInvoice(id, actorOf(access.session));
  if (!removed) {
    return NextResponse.json(
      { error: "فقط پیش‌نویس بدون پرداخت حذف می‌شود؛ سایر فاکتورها را لغو کنید." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
