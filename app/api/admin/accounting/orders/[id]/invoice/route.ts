import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { convertOrderToInvoice } from "@/lib/accounting/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Turns one custom order into a sales invoice. */
export async function POST(_request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const { id } = await params;
  const result = await convertOrderToInvoice(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ invoiceNumber: result.invoiceNumber }, { status: 201 });
}
