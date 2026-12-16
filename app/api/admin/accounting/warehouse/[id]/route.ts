import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteWarehouseItem, updateWarehouseItem } from "@/lib/accounting/warehouse";
import { validateWarehouseItemInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validateWarehouseItemInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { id } = await params;
  try {
    const result = await updateWarehouseItem(id, parsed.value);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ item: result.value });
  } catch (error) {
    console.error("updateWarehouseItem failed", error);
    return NextResponse.json({ error: "ویرایش کالای انبار ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const { id } = await params;
  try {
    const result = await deleteWarehouseItem(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("deleteWarehouseItem failed", error);
    return NextResponse.json({ error: "حذف کالای انبار ناموفق بود." }, { status: 500 });
  }
}
