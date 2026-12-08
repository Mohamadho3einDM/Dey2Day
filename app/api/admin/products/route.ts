import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createProduct, listProducts } from "@/lib/products";
import { validateProductInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function guard() {
  if (await isAuthenticated()) return null;
  return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  return NextResponse.json(
    {
      products: await listProducts({
        status: "all",
        includeInactiveCategories: true,
      }),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = validateProductInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const product = await createProduct(parsed.value);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("createProduct failed", error);
    return NextResponse.json({ error: "ذخیرهٔ محصول ناموفق بود." }, { status: 500 });
  }
}
