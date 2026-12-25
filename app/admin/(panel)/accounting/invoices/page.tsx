import Link from "next/link";
import { faNumber } from "@/lib/format";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import type { InvoiceStatus } from "@/lib/accounting/types";
import { InvoicesExport } from "@/components/admin/accounting/invoices-export";
import { InvoicesTable } from "@/components/admin/accounting/invoices-table";
import { formatMoney } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "open", label: "باز" },
  { value: "draft", label: "پیش‌نویس" },
  { value: "registered", label: "ثبت‌شده" },
  { value: "issued", label: "صادرشده" },
  { value: "delivered", label: "تحویل‌شده" },
  { value: "debt", label: "دارای بدهی" },
  { value: "settled", label: "تسویه‌شده" },
  { value: "canceled", label: "لغوشده" },
];

interface PageProps {
  searchParams: Promise<{ status?: string; q?: string }>;
}

export default async function InvoiceListPage({ searchParams }: PageProps) {
  await requirePage("invoices");
  const { status = "all", q = "" } = await searchParams;
  const invoices = await listInvoices({
    status: status as InvoiceStatus | "all" | "open" | "undelivered",
    q: q || undefined,
  });



  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
          <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">فاکتورهای فروش</h1>

        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/accounting/invoices/new" className="btn btn-primary btn-sm">
            فاکتور جدید
          </Link>
          <InvoicesExport invoices={invoices} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          const href = filter.value === "all" ? "/admin/accounting/invoices" : `/admin/accounting/invoices?status=${filter.value}`;
          return (
            <Link
              key={filter.value}
              href={href}
              className={`rounded-full px-3.5 py-1.5 text-[0.76rem] transition ${
                active
                  ? "bg-plum text-white"
                  : "border border-plum/15 bg-white/70 text-ink-soft hover:text-plum"
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <form action="/admin/accounting/invoices" method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          className="input"
          placeholder="جست‌وجو در نام یا کد مشتری، شمارهٔ فاکتور یا توضیحات…"
          aria-label="جست‌وجوی فاکتور"
        />
        <button type="submit" className="btn btn-ghost btn-sm shrink-0">
          جست‌وجو
        </button>
      </form>

      <InvoicesTable invoices={invoices} />

    </div>
  );
}
