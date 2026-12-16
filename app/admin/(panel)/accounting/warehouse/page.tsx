import { WarehouseManager } from "@/components/admin/accounting/warehouse-manager";
import { requirePage } from "@/lib/admin-access";
import { listSellableProducts } from "@/lib/accounting/products";
import {
  listWarehouseItems,
  listWarehouseLinks,
  listWarehouseMovements,
} from "@/lib/accounting/warehouse";
import { todayIso } from "@/lib/accounting/utils";

export const dynamic = "force-dynamic";

export default async function WarehousePage() {
  await requirePage("warehouse");
  const [items, movements, links, products] = await Promise.all([
    listWarehouseItems(),
    listWarehouseMovements({ limit: 500 }),
    listWarehouseLinks(),
    listSellableProducts(),
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING — WAREHOUSE</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">انبار و انبارگردانی</h1>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-ink-soft">
        موجودی هر کالا از روی ورود و خروج‌های ثبت‌شده حساب می‌شود. خرید مواد با ثبت هزینه به
        انبار اضافه می‌شود، فروش محصولات با فاکتور از انبار کم می‌کند و هر ورود و خروج با نام
        ثبت‌کننده و ساعت دقیق در جدول گردش می‌ماند. انبار یخچالی و انبار غیر یخچالی از
        هم جدا هستند و هر کدام جدول‌های خودشان را دارند.
      </p>

      <div className="mt-6">
        <WarehouseManager
          items={items}
          movements={movements}
          links={links}
          products={products.map((product) => ({
            id: product.id,
            title: product.title,
            unit: product.unit,
          }))}
          today={todayIso()}
        />
      </div>
    </div>
  );
}
