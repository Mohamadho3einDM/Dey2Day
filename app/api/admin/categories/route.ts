import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createCategory, listCategories } from "@/lib/categories";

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
    { categories: await listCategories() },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });
  }

  const result = await createCategory(body.name, body.isActive !== false);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ category: result.category }, { status: 201 });
}
