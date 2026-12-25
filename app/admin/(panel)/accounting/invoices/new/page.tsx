import Link from "next/link";
import { InvoiceForm } from "@/components/admin/accounting/invoice-form";
import { requirePage } from "@/lib/admin-access";
import { listCategories } from "@/lib/categories";
import { listCustomers } from "@/lib/accounting/customers";
import { listSellableProducts } from "@/lib/accounting/products";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";
import { todayIso } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const session = await requirePage("invoices");
  // Deleted customers are hidden here; restore them from the customers page.
  const [customers, products, cards, categories] = await Promise.all([
    listCustomers(),
    listSellableProducts(),
    listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    listCategories(),
  ]);
  const categoryNames = categories
    .filter((category) => category.isActive)
    .map((category) => category.name);

  return (
    <div>
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin/accounting/invoices"
          className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-plum"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
          بازگشت به فاکتورها
        </Link>
        <h1 className="mt-2 text-[1.6rem] leading-tight text-plum-deep">فاکتور فروش جدید</h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          قیمت هر قلم در خود فاکتور ذخیره می‌شود؛ تغییر قیمت محصول، فاکتورهای قبلی را عوض
          نمی‌کند.
        </p>
      </div>

      <div className="mt-6">
        <InvoiceForm
          customers={customers}
          products={products}
          cards={cards}
          categories={categoryNames}
          today={todayIso()}
        />
      </div>
    </div>
  );
}
