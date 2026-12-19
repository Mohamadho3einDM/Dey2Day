import Link from "next/link";
import { requirePage } from "@/lib/admin-access";
import { listOrders } from "@/lib/accounting/orders";
import type { CakeOrder } from "@/lib/accounting/types";
import { addDaysIso, isValidIsoDate, todayIso, ORDER_STATUS_LABELS } from "@/lib/accounting/utils";
import { faNumber, formatFaDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("fa-IR", { weekday: "long" });

function weekdayName(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return WEEKDAY_FORMATTER.format(date);
}

interface DayBucket {
  iso: string;
  orders: CakeOrder[];
}

function groupByDay(orders: CakeOrder[]): DayBucket[] {
  const map = new Map<string, CakeOrder[]>();
  for (const order of orders) {
    const key = order.deliveryDate || "";
    if (!key) continue;
    const bucket = map.get(key) ?? [];
    bucket.push(order);
    map.set(key, bucket);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([iso, list]) => ({ iso, orders: list }));
}

function aggregateItems(orders: CakeOrder[]): { title: string; quantity: number }[] {
  const map = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      const title = item.title?.trim() || "بدون عنوان";
      const quantity = Number(item.quantity) || 1;
      map.set(title, (map.get(title) ?? 0) + quantity);
    }
  }
  return [...map.entries()]
    .map(([title, quantity]) => ({ title, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.title.localeCompare(b.title, "fa"));
}

function itemSummaryLine(items: { title: string; quantity: number }[]): string {
  if (items.length === 0) return "بدون آیتم";
  return items.map((item) => `${faNumber(item.quantity)} ${item.title}`).join("، ");
}

export default async function DeliveryReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePage("orders");
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const today = todayIso();
  const rawDays = pick("days");
  const days = rawDays === "7" ? 7 : rawDays === "30" ? 30 : 14;
  const to = addDaysIso(today, days - 1);

  const rawDay = pick("day");
  const selectedDay =
    rawDay && rawDay !== "all" && isValidIsoDate(rawDay) ? rawDay : "all";

  const orders = await listOrders({ status: "open", from: today, to });
  const buckets = groupByDay(orders);
  const bucketByDay = new Map(buckets.map((bucket) => [bucket.iso, bucket]));

  const selectedOrders =
    selectedDay === "all"
      ? orders
      : bucketByDay.get(selectedDay)?.orders ?? [];
  const selectedSummary = aggregateItems(selectedOrders);
  const overallSummary = aggregateItems(orders);

  const dayTabs = Array.from({ length: days }, (_, index) => addDaysIso(today, index));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING — DELIVERY</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            گزارش تحویل
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            سفارش‌های آینده را بر اساس روز تحویل ببینید و برنامهٔ پخت را بچینید.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/accounting/orders" className="btn btn-ghost">
            سفارش‌ها
          </Link>
          <Link href="/admin" className="btn btn-ghost">
            داشبورد
          </Link>
        </div>
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[7, 14, 30].map((value) => {
              const active = value === days;
              return (
                <Link
                  key={value}
                  href={`/admin/delivery?days=${value}&day=${selectedDay}`}
                  className={`rounded-full px-3.5 py-1.5 text-[0.76rem] transition ${
                    active
                      ? "bg-plum text-white"
                      : "border border-plum/15 bg-white/70 text-ink-soft hover:text-plum"
                  }`}
                >
                  {value === 7 ? "۷ روز" : value === 14 ? "۱۴ روز" : "۳۰ روز"}
                </Link>
              );
            })}
          </div>
          <p className="text-[0.72rem] text-ink-soft">
            بازه: {formatFaDate(today)} تا {formatFaDate(to)}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/admin/delivery?days=${days}&day=all`}
            className={`rounded-full border px-3.5 py-1.5 text-[0.74rem] transition ${
              selectedDay === "all"
                ? "border-plum bg-plum text-white"
                : "border-plum/15 bg-white/70 text-plum-deep hover:bg-white hover:text-plum"
            }`}
          >
            همهٔ روزها
          </Link>
          {dayTabs.map((iso) => {
            const active = selectedDay === iso;
            const hasOrders = bucketByDay.has(iso);
            return (
              <Link
                key={iso}
                href={`/admin/delivery?days=${days}&day=${iso}`}
                className={`rounded-full border px-3.5 py-1.5 text-[0.74rem] transition ${
                  active
                    ? "border-plum bg-plum text-white"
                    : hasOrders
                      ? "border-plum/15 bg-white/70 text-plum-deep hover:bg-white hover:text-plum"
                      : "border-plum/8 bg-cream/40 text-ink-soft/60"
                }`}
              >
                {weekdayName(iso)} {formatFaDate(iso).split(" ")[0]}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-plum/10 bg-gradient-to-br from-lilac-soft to-white p-5">
          <p className="text-[0.72rem] text-ink-soft">سفارش‌های باز</p>
          <p className="mt-3 text-[1.6rem] font-semibold leading-none text-plum-deep">
            {faNumber(orders.length)}
          </p>
          <p className="mt-2 text-[0.68rem] text-ink-soft/70">در بازهٔ انتخابی</p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-gradient-to-br from-mint/50 to-white p-5">
          <p className="text-[0.72rem] text-ink-soft">روزهای با سفارش</p>
          <p className="mt-3 text-[1.6rem] font-semibold leading-none text-plum-deep">
            {faNumber(buckets.length)}
          </p>
          <p className="mt-2 text-[0.68rem] text-ink-soft/70">از {faNumber(days)} روز</p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-gradient-to-br from-blush/50 to-white p-5">
          <p className="text-[0.72rem] text-ink-soft">تعداد آیتم‌ها</p>
          <p className="mt-3 text-[1.6rem] font-semibold leading-none text-plum-deep">
            {faNumber(selectedSummary.reduce((sum, item) => sum + item.quantity, 0))}
          </p>
          <p className="mt-2 text-[0.68rem] text-ink-soft/70">
            {selectedDay === "all" ? "همهٔ روزها" : "روز انتخاب‌شده"}
          </p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-gradient-to-br from-sand/70 to-white p-5">
          <p className="text-[0.72rem] text-ink-soft">انواع آیتم</p>
          <p className="mt-3 text-[1.6rem] font-semibold leading-none text-plum-deep">
            {faNumber(selectedSummary.length)}
          </p>
          <p className="mt-2 text-[0.68rem] text-ink-soft/70">عنوان متفاوت</p>
        </div>
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-plum-deep">
              {selectedDay === "all" ? "جمع کل آیتم‌ها" : `جمع آیتم‌های ${formatFaDate(selectedDay)}`}
            </h2>
            <p className="mt-1 text-[0.7rem] text-ink-soft">
              {itemSummaryLine(selectedSummary)}
            </p>
          </div>
        </div>
        {selectedSummary.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft">در این بازه سفارشی ثبت نشده است.</p>
        ) : (
          <ul className="mt-4 divide-y divide-plum/6">
            {selectedSummary.map((item) => (
              <li key={item.title} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-[0.84rem] text-ink">{item.title}</span>
                <span className="text-[0.84rem] font-semibold text-plum-deep">
                  {faNumber(item.quantity)} عدد
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedDay === "all" ? (
        <div className="mt-6 space-y-6">
          {buckets.length === 0 ? (
            <section className="rounded-3xl border border-plum/10 bg-white/80 p-6 text-center">
              <p className="text-sm text-ink-soft">در این بازه سفارش بازی وجود ندارد.</p>
            </section>
          ) : (
            buckets.map((bucket) => {
              const daySummary = aggregateItems(bucket.orders);
              return (
                <section
                  key={bucket.iso}
                  className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
                    <div>
                      <h2 className="text-sm font-semibold text-plum-deep">
                        {weekdayName(bucket.iso)} — {formatFaDate(bucket.iso)}
                      </h2>
                      <p className="mt-1 text-[0.7rem] text-ink-soft">
                        {itemSummaryLine(daySummary)}
                      </p>
                    </div>
                    <span className="text-[0.7rem] text-ink-soft">
                      {faNumber(bucket.orders.length)} سفارش
                    </span>
                  </div>
                  <ul className="divide-y divide-plum/6">
                    {bucket.orders.map((order) => (
                      <li key={order.id} className="px-5 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[0.84rem] font-semibold text-ink">
                              سفارش شمارهٔ {faNumber(order.number)}
                              {order.deliveryTime ? (
                                <span className="ms-2 text-[0.72rem] text-ink-soft">
                                  ساعت {order.deliveryTime}
                                </span>
                              ) : null}
                            </p>
                            <p className="mt-1 text-[0.74rem] text-ink-soft">
                              {order.customerName || "—"}
                              {order.recipientName && order.recipientName !== order.customerName
                                ? ` — تحویل‌گیرنده: ${order.recipientName}`
                                : ""}
                            </p>
                          </div>
                          <span className="rounded-full bg-lilac-soft/70 px-2.5 py-1 text-[0.66rem] text-plum-deep">
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1 text-[0.74rem] text-ink-soft">
                          {order.items.map((item, index) => (
                            <li key={`${order.id}-${index}`}>
                              {faNumber(item.quantity)} × {item.title}
                              {item.flavor ? ` (${item.flavor})` : ""}
                              {item.weightGrams ? ` — ${faNumber(item.weightGrams)} گرم` : ""}
                            </li>
                          ))}
                        </ul>
                        {order.note ? (
                          <p className="mt-2 text-[0.7rem] text-ink-soft/80">یادداشت: {order.note}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </div>
      ) : (
        <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
            <h2 className="text-sm font-semibold text-plum-deep">
              سفارش‌های {formatFaDate(selectedDay)}
            </h2>
            <span className="text-[0.7rem] text-ink-soft">
              {faNumber(selectedOrders.length)} سفارش
            </span>
          </div>
          {selectedOrders.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-soft">
              در این روز سفارش بازی وجود ندارد.
            </p>
          ) : (
            <ul className="divide-y divide-plum/6">
              {selectedOrders.map((order) => (
                <li key={order.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[0.84rem] font-semibold text-ink">
                        سفارش شمارهٔ {faNumber(order.number)}
                        {order.deliveryTime ? (
                          <span className="ms-2 text-[0.72rem] text-ink-soft">
                            ساعت {order.deliveryTime}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-[0.74rem] text-ink-soft">
                        {order.customerName || "—"}
                        {order.recipientName && order.recipientName !== order.customerName
                          ? ` — تحویل‌گیرنده: ${order.recipientName}`
                          : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-lilac-soft/70 px-2.5 py-1 text-[0.66rem] text-plum-deep">
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-[0.74rem] text-ink-soft">
                    {order.items.map((item, index) => (
                      <li key={`${order.id}-${index}`}>
                        {faNumber(item.quantity)} × {item.title}
                        {item.flavor ? ` (${item.flavor})` : ""}
                        {item.weightGrams ? ` — ${faNumber(item.weightGrams)} گرم` : ""}
                      </li>
                    ))}
                  </ul>
                  {order.note ? (
                    <p className="mt-2 text-[0.7rem] text-ink-soft/80">یادداشت: {order.note}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

