import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import { convertOrderToInvoice } from "@/lib/accounting/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Turns one custom order into a sales invoice. */
export async function POST(_request: Request, { params }: Params) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const { id } = await params;
  const result = await convertOrderToInvoice(id, actorOf(access.session));
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ invoiceNumber: result.invoiceNumber }, { status: 201 });
}
