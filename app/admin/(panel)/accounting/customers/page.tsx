import { CustomersManager } from "@/components/admin/accounting/customers-manager";
import { requirePage } from "@/lib/admin-access";
import { listCustomers } from "@/lib/accounting/customers";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requirePage("customers");
  const customers = await listCustomers(undefined, { includeDeleted: true });

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">مشتریان</h1>
      <p className="mt-2 text-sm text-ink-soft">
        نام، تماس و آدرس مشتری‌ها. ماندهٔ هر مشتری از فاکتورها و دریافت‌ها خودکار حساب می‌شود.
      </p>

      <div className="mt-6">
        <CustomersManager customers={customers} />
      </div>
    </div>
  );
}
