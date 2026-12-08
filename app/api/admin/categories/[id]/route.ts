import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteCategory, setCategoryActive } from "@/lib/categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function guard() {
  if (await isAuthenticated()) return null;
  return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
}

export async function PATCH(request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  if (!body || typeof body.isActive !== "boolean") {
    return NextResponse.json({ error: "وضعیت دسته نامعتبر است." }, { status: 400 });
  }

  const category = await setCategoryActive(id, body.isActive);
  if (!category) {
    return NextResponse.json({ error: "دسته پیدا نشد." }, { status: 404 });
  }

  return NextResponse.json({ category });
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const result = await deleteCategory(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true });
}
