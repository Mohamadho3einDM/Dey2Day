import Link from "next/link";
import { OrdersManager } from "@/components/admin/accounting/orders-manager";
import { requirePage } from "@/lib/admin-access";
import { listCategories } from "@/lib/categories";
import { listCustomers } from "@/lib/accounting/customers";
import { listOrders } from "@/lib/accounting/orders";
import { listSellableProducts } from "@/lib/accounting/products";
import type { OrderStatus } from "@/lib/accounting/types";
import { todayIso } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "open", label: "در جریان" },
  { value: "registered", label: "ثبت‌شده" },
  { value: "preparing", label: "در حال آماده‌سازی" },
  { value: "ready", label: "آمادهٔ تحویل" },
  { value: "delivered", label: "تحویل‌شده" },
  { value: "settled", label: "تسویه‌شده" },
  { value: "canceled", label: "لغوشده" },
];

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function OrdersPage({ searchParams }: PageProps) {
  await requirePage("orders");
  const { status = "all" } = await searchParams;
  const [orders, customers, categories, products] = await Promise.all([
    listOrders({ status: status as OrderStatus | "all" | "open" }),
    // Deleted customers stay in the list, so an old order keeps showing its name.
    listCustomers(undefined, { includeDeleted: true }),
    listCategories(),
    listSellableProducts(),
  ]);
  const categoryNames = categories
    .filter((category) => category.isActive)
    .map((category) => category.name);

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">سفارش‌های سفارشی</h1>
      <p className="mt-2 text-sm text-ink-soft">
        کیک تولد و سفارش خاص: از ثبت تا تحویل و تبدیل به فاکتور.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          const href =
            filter.value === "all"
              ? "/admin/accounting/orders"
              : `/admin/accounting/orders?status=${filter.value}`;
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

      <div className="mt-6">
        <OrdersManager
          orders={orders}
          customers={customers}
          categories={categoryNames}
          products={products}
          today={todayIso()}
        />
      </div>
    </div>
  );
}
