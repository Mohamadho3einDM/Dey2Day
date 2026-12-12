import { ExpensesManager } from "@/components/admin/accounting/expenses-manager";
import { requirePage } from "@/lib/admin-access";
import { listExpenseCategories, listExpenses } from "@/lib/accounting/expenses";
import { todayIso } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  await requirePage("expenses");
  const [expenses, categories] = await Promise.all([listExpenses({ limit: 100 }), listExpenseCategories()]);

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">هزینه‌ها</h1>
      <p className="mt-2 text-sm text-ink-soft">
        خرید مواد اولیه، بسته‌بندی، حمل، حقوق و هر هزینهٔ دیگر کارگاه.
      </p>

      <div className="mt-6">
        <ExpensesManager expenses={expenses} categories={categories} today={todayIso()} />
      </div>
    </div>
  );
}
