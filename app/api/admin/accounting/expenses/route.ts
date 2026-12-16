import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import {
  createExpense,
  createExpenseCategory,
  deleteExpense,
  listExpenseCategories,
  listExpenses,
} from "@/lib/accounting/expenses";
import { validateExpenseInput } from "@/lib/accounting/validation";
import { clampLimit } from "@/lib/sql-safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await guard("expenses");
  if (!access.ok) return access.response;

  const params = new URL(request.url).searchParams;
  const [expenses, categories] = await Promise.all([
    listExpenses({
      category: params.get("category") ?? undefined,
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      q: params.get("q") ?? undefined,
      sourceCardId: params.get("sourceCardId") ?? undefined,
      limit: clampLimit(params.get("limit"), 0, 5000) || undefined,
    }),
    listExpenseCategories(),
  ]);

  return NextResponse.json(
    { expenses, categories },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const access = await guard("expenses");
  if (!access.ok) return access.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });

  // A new category is saved on its own, before any expense uses it.
  if (typeof body.newCategory === "string" && !body.title) {
    const added = await createExpenseCategory(body.newCategory);
    if (!added) return NextResponse.json({ error: "نام دسته نامعتبر است." }, { status: 400 });
    return NextResponse.json({ categories: await listExpenseCategories() }, { status: 201 });
  }

  const parsed = validateExpenseInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    await createExpenseCategory(parsed.value.category);
    const expense = await createExpense(parsed.value, actorOf(access.session));
    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    console.error("createExpense failed", error);
    return NextResponse.json({ error: "ثبت هزینه ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const access = await guard("expenses");
  if (!access.ok) return access.response;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسهٔ هزینه لازم است." }, { status: 400 });

  const removed = await deleteExpense(id, actorOf(access.session));
  if (!removed) return NextResponse.json({ error: "هزینه پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
