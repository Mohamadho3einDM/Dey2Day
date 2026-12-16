import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import { createManualMovement, deleteManualMovement } from "@/lib/accounting/warehouse";
import { validateWarehouseMovementInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validateWarehouseMovementInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createManualMovement(parsed.value, actorOf(access.session));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ movement: result.value }, { status: 201 });
  } catch (error) {
    console.error("createManualMovement failed", error);
    return NextResponse.json({ error: "ثبت گردش انبار ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسهٔ گردش لازم است." }, { status: 400 });

  try {
    const result = await deleteManualMovement(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("deleteManualMovement failed", error);
    return NextResponse.json({ error: "حذف گردش انبار ناموفق بود." }, { status: 500 });
  }
}
