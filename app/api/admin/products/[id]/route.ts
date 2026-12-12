import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import {
  deleteProduct,
  getProductById,
  setArchived,
  setDeleted,
  updateProduct,
} from "@/lib/products";
import { validateProductInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function guard() {
  if (await isAuthenticated()) return null;
  return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
}

export async function GET(_request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PATCH(request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as
    | (Record<string, unknown> & { statusOnly?: boolean })
    | null;

  if (!body) {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });
  }

  // Bring a soft-deleted product back to the site.
  if (body.statusOnly === true && typeof body.isDeleted === "boolean") {
    const product = await setDeleted(id, body.isDeleted);
    if (!product) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
    return NextResponse.json({ product });
  }

  // Lightweight status toggle used by the dashboard switch.
  if (body.statusOnly === true) {
    if (typeof body.isArchived !== "boolean") {
      return NextResponse.json({ error: "وضعیت نامعتبر است." }, { status: 400 });
    }
    const product = await setArchived(id, body.isArchived);
    if (!product) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
    return NextResponse.json({ product });
  }

  const parsed = validateProductInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const product = await updateProduct(id, parsed.value);
    if (!product) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("updateProduct failed", error);
    return NextResponse.json({ error: "ویرایش محصول ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const removed = await deleteProduct(id);
  if (!removed) return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
