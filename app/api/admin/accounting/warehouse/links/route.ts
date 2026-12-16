import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { setItemProductLinks } from "@/lib/accounting/warehouse";
import { validateWarehouseLinksInput } from "@/lib/accounting/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Replaces the list of products one warehouse item feeds. */
export async function POST(request: Request) {
  const access = await guard("warehouse");
  if (!access.ok) return access.response;

  const body = await request.json().catch(() => null);
  const parsed = validateWarehouseLinksInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await setItemProductLinks(parsed.value.itemId, parsed.value.links);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ links: result.value });
  } catch (error) {
    console.error("setItemProductLinks failed", error);
    return NextResponse.json({ error: "ذخیرهٔ ارتباط محصولات ناموفق بود." }, { status: 500 });
  }
}
