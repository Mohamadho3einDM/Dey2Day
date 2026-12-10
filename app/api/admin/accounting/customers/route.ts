import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createCustomer, listCustomers } from "@/lib/accounting/customers";
import { validateCustomerInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q") ?? undefined;
  return NextResponse.json(
    { customers: await listCustomers(q) },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = validateCustomerInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createCustomer(parsed.value);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ customer: result.customer }, { status: 201 });
  } catch (error) {
    console.error("createCustomer failed", error);
    return NextResponse.json({ error: "ثبت مشتری ناموفق بود." }, { status: 500 });
  }
}
