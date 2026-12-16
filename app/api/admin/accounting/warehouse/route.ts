import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import {
  createWarehouseItem,
  listWarehouseItems,
  listWarehouseLinks,
  listWarehouseMovements,
} from "@/lib/accounting/warehouse";
import { validateWarehouseItemInput } from "@/lib/accounting/validation";
import { clampLimit } from "@/lib/sql-safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const direction = params.get("direction");
  const [items, movements, links] = await Promise.all([
    listWarehouseItems(),
    listWarehouseMovements({
      itemId: params.get("itemId") ?? undefined,
      direction: direction === "in" || direction === "out" ? direction : "all",
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      q: params.get("q") ?? undefined,
      limit: clampLimit(params.get("limit"), 0, 5000) || undefined,
    }),
    listWarehouseLinks(),
  ]);

  return NextResponse.json(
    { items, movements, links },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validateWarehouseItemInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createWarehouseItem(parsed.value, actorOf(access.session));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ item: result.value }, { status: 201 });
  } catch (error) {
    console.error("createWarehouseItem failed", error);
    return NextResponse.json({ error: "ثبت کالای انبار ناموفق بود." }, { status: 500 });
  }
}
