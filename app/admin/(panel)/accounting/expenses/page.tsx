import { ExpensesManager } from "@/components/admin/accounting/expenses-manager";
import { requirePage } from "@/lib/admin-access";
import { listExpenseCategories, listExpenses } from "@/lib/accounting/expenses";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";
import { todayIso } from "@/lib/accounting/utils";
import { listWarehouseItems } from "@/lib/accounting/warehouse";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const session = await requirePage("expenses");
  const [expenses, categories, cards, warehouseItems] = await Promise.all([
    listExpenses({ limit: 100 }),
    listExpenseCategories(),
    listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    listWarehouseItems(),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">هزینه‌ها</h1>
      <p className="mt-2 text-sm text-ink-soft">
        خرید مواد اولیه، بسته‌بندی، حمل، حقوق و هر هزینهٔ دیگر کارگاه.
      </p>

      <div className="mt-6">
        <ExpensesManager
          expenses={expenses}
          categories={categories}
          cards={cards}
          today={todayIso()}
          warehouseItems={warehouseItems.map((item) => ({
            id: item.id,
            name: item.storage === "cold" ? `${item.name} (یخچالی)` : item.name,
            unit: item.unit,
            stock: item.stock,
          }))}
        />
      </div>
    </div>
  );
}
