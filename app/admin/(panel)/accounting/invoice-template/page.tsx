import { InvoiceTemplateBuilder } from "@/components/admin/accounting/invoice-template-builder";
import { requirePage } from "@/lib/admin-access";
import { getInvoiceTemplates } from "@/lib/accounting/invoice-template-store";

export const dynamic = "force-dynamic";

export default async function InvoiceTemplatePage() {
  await requirePage("invoices");
  const templates = await getInvoiceTemplates();

  return (
    <div className="mx-auto min-w-0 max-w-7xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING — PRINT INVOICE</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">قالب فاکتور چاپی</h1>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-ink-soft">
        برای هر نوع فاکتور (رسمی، غیر رسمی، عمده‌فروشی، هدیه، کافه‌ای و…) یک قالب جدا دارید.
        نوشته‌های سربرگ و فوتر، جای بخش‌های فاکتور و لایه‌های اضافه را از همین‌جا عوض کنید. هر
        تغییری که ذخیره کنید روی فاکتورهای چاپی همان نوع، از جمله فاکتورهای قبلی، اعمال می‌شود.
      </p>

      <div className="mt-6">
        <InvoiceTemplateBuilder initial={templates} />
      </div>
    </div>
  );
}
