import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteCustomer, restoreCustomer, updateCustomer } from "@/lib/accounting/customers";
import { validateCustomerInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  // Bring a hidden customer back to the list.
  if (body && (body as { restore?: boolean }).restore === true) {
    const { id } = await params;
    const result = await restoreCustomer(id);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ customer: result.customer });
  }

  const parsed = validateCustomerInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { id } = await params;
  const result = await updateCustomer(id, parsed.value);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ customer: result.customer });
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const { id } = await params;
  const result = await deleteCustomer(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
