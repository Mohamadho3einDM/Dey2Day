import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createInvoice, listInvoices } from "@/lib/accounting/invoices";
import { validateInvoiceInput } from "@/lib/accounting/validation";
import type { InvoiceStatus } from "@/lib/accounting/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = new Set(["all", "open", "draft", "issued", "debt", "settled", "canceled"]);

export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const rawStatus = params.get("status") ?? "all";
  const status = (STATUSES.has(rawStatus) ? rawStatus : "all") as InvoiceStatus | "all" | "open";

  return NextResponse.json(
    {
      invoices: await listInvoices({
        q: params.get("q") ?? undefined,
        status,
        from: params.get("from") ?? undefined,
        to: params.get("to") ?? undefined,
        customerId: params.get("customerId") ?? undefined,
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
  const parsed = validateInvoiceInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createInvoice(parsed.value);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ invoice: result.invoice }, { status: 201 });
  } catch (error) {
    console.error("createInvoice failed", error);
    return NextResponse.json({ error: "ثبت فاکتور ناموفق بود." }, { status: 500 });
  }
}
