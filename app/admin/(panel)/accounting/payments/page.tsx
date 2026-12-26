import { PaymentsPanel } from "@/components/admin/accounting/payments-panel";
import { requirePage } from "@/lib/admin-access";
import { listCustomers } from "@/lib/accounting/customers";
import { listInvoices } from "@/lib/accounting/invoices";
import { listPayments } from "@/lib/accounting/payments";
import { listActiveSourceCards, visibleCardIds } from "@/lib/accounting/source-cards";
import { todayIso } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const session = await requirePage("payments");
  const [payments, openInvoices, cards, customers] = await Promise.all([
    listPayments({ limit: 100 }),
    listInvoices({ status: "open", limit: 200 }),
    listActiveSourceCards().then((all) => visibleCardIds(all, session)),
    listCustomers(),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">دریافت و پرداخت</h1>
      <p className="mt-2 text-sm text-ink-soft">
        دریافت از مشتری روی فاکتور می‌نشیند و مانده را به‌روز می‌کند. پرداخت‌های دیگر هم اینجا
        ثبت می‌شوند.
      </p>

      <div className="mt-6">
        <PaymentsPanel
          payments={payments}
          cards={cards}
          today={todayIso()}
          invoices={openInvoices.map((invoice) => ({
            id: invoice.id,
            number: invoice.number,
            customerName: invoice.customerName,
            balance: invoice.balance,
          }))}
          customers={customers.map((customer) => ({
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            cardNumber: customer.cardNumber,
          }))}
        />
      </div>
    </div>
  );
}
