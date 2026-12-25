import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { normalizeInvoiceTemplate } from "@/lib/accounting/invoice-template";
import { getInvoiceTemplates, saveInvoiceTemplate } from "@/lib/accounting/invoice-template-store";
import { isInvoiceTypeId, normalizeInvoiceType } from "@/lib/accounting/invoice-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function GET() {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  return json({ templates: await getInvoiceTemplates() });
}

export async function PUT(request: Request) {
  const access = await guard("invoices");
  if (!access.ok) return access.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "داده‌های قالب فاکتور معتبر نیست." }, 400);

  // Accepts { type, template }; an older caller sending the template itself
  // is treated as the unofficial invoice kind.
  const type = isInvoiceTypeId(body.type) ? body.type : normalizeInvoiceType(body.type);
  const rawTemplate = body.template && typeof body.template === "object" ? body.template : body;
  const parsed = normalizeInvoiceTemplate(rawTemplate);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  try {
    await saveInvoiceTemplate(type, parsed.template);
    return json({ type, template: parsed.template });
  } catch (error) {
    console.error("saveInvoiceTemplate failed", error);
    return json({ error: "ذخیرهٔ قالب فاکتور ناموفق بود." }, 500);
  }
}
