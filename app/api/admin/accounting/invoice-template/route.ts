import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { normalizeInvoiceTemplate } from "@/lib/accounting/invoice-template";
import { getInvoiceTemplate, saveInvoiceTemplate } from "@/lib/accounting/invoice-template-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function GET() {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  return json({ template: await getInvoiceTemplate() });
}

export async function PUT(request: Request) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = normalizeInvoiceTemplate(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  try {
    await saveInvoiceTemplate(parsed.template);
    return json({ template: parsed.template });
  } catch (error) {
    console.error("saveInvoiceTemplate failed", error);
    return json({ error: "ذخیرهٔ قالب فاکتور ناموفق بود." }, 500);
  }
}
