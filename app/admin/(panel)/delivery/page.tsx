import Link from "next/link";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import type { Invoice } from "@/lib/accounting/types";
import { addDaysIso, isValidIsoDate, todayIso, INVOICE_STATUS_LABELS } from "@/lib/accounting/utils";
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
  invoices: Invoice[];
}

function groupByDay(invoices: Invoice[]): DayBucket[] {
  const map = new Map<string, Invoice[]>();
  for (const invoice of invoices) {
    const key = invoice.deliveryDate || "";
    if (!key) continue;
    const bucket = map.get(key) ?? [];
    bucket.push(invoice);
    map.set(key, bucket);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([iso, list]) => ({ iso, invoices: list }));
}

function aggregateItems(invoices: Invoice[]): { title: string; quantity: number }[] {
  const map = new Map<string, number>();
  for (const invoice of invoices) {
    for (const item of invoice.items) {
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

function sortForDelivery(invoices: Invoice[]): Invoice[] {
  return [...invoices].sort((a, b) => {
    if (a.deliveryDate !== b.deliveryDate) return a.deliveryDate < b.deliveryDate ? -1 : 1;
    return (a.deliveryTime || "").localeCompare(b.deliveryTime || "");
  });
}

function InvoiceDeliveryRow({ invoice }: { invoice: Invoice }) {
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[0.84rem] font-semibold text-ink">
            فاکتور شمارهٔ {faNumber(invoice.number)}
            {invoice.deliveryTime ? (
              <span className="ms-2 text-[0.72rem] text-ink-soft">ساعت {invoice.deliveryTime}</span>
            ) : null}
          </p>
          <p className="mt-1 text-[0.74rem] text-ink-soft">
            {invoice.customerName || "—"}
            {invoice.recipientName && invoice.recipientName !== invoice.customerName
              ? ` — تحویل‌گیرنده: ${invoice.recipientName}`
              : ""}
            {invoice.recipientPhone && invoice.recipientPhone !== invoice.customerPhone
              ? ` (${invoice.recipientPhone})`
              : ""}
          </p>
        </div>
        <span className="rounded-full bg-lilac-soft/70 px-2.5 py-1 text-[0.66rem] text-plum-deep">
          {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-[0.74rem] text-ink-soft">
        {invoice.items.map((item, index) => (
          <li key={`${invoice.id}-${index}`}>
            {faNumber(item.quantity)} × {item.title}
            {item.flavor ? ` (${item.flavor})` : ""}
            {item.weightGrams ? ` — ${faNumber(item.weightGrams)} گرم` : ""}
          </li>
        ))}
      </ul>
      {invoice.note ? (
        <p className="mt-2 text-[0.7rem] text-ink-soft/80">یادداشت: {invoice.note}</p>
      ) : null}
    </li>
  );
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

  const invoices = sortForDelivery(
    await listInvoices({ status: "undelivered", deliveryFrom: today, deliveryTo: to }),
  );
  const buckets = groupByDay(invoices);
  const bucketByDay = new Map(buckets.map((bucket) => [bucket.iso, bucket]));

  const selectedInvoices =
    selectedDay === "all"
      ? invoices
      : bucketByDay.get(selectedDay)?.invoices ?? [];
  const selectedSummary = aggregateItems(selectedInvoices);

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
            فاکتورهای آینده را بر اساس روز تحویل ببینید و برنامهٔ پخت را بچینید.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/accounting/invoices" className="btn btn-ghost">
            فاکتورها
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
            const hasInvoices = bucketByDay.has(iso);
            return (
              <Link
                key={iso}
                href={`/admin/delivery?days=${days}&day=${iso}`}
                className={`rounded-full border px-3.5 py-1.5 text-[0.74rem] transition ${
                  active
                    ? "border-plum bg-plum text-white"
                    : hasInvoices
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
          <p className="text-[0.72rem] text-ink-soft">فاکتورهای در انتظار تحویل</p>
          <p className="mt-3 text-[1.6rem] font-semibold leading-none text-plum-deep">
            {faNumber(invoices.length)}
          </p>
          <p className="mt-2 text-[0.68rem] text-ink-soft/70">در بازهٔ انتخابی</p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-gradient-to-br from-mint/50 to-white p-5">
          <p className="text-[0.72rem] text-ink-soft">روزهای با تحویل</p>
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
          <p className="mt-4 text-sm text-ink-soft">در این بازه فاکتوری برای تحویل ثبت نشده است.</p>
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
              <p className="text-sm text-ink-soft">در این بازه فاکتور در انتظار تحویلی وجود ندارد.</p>
            </section>
          ) : (
            buckets.map((bucket) => {
              const daySummary = aggregateItems(bucket.invoices);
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
                      {faNumber(bucket.invoices.length)} فاکتور
                    </span>
                  </div>
                  <ul className="divide-y divide-plum/6">
                    {bucket.invoices.map((invoice) => (
                      <InvoiceDeliveryRow key={invoice.id} invoice={invoice} />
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
              فاکتورهای {formatFaDate(selectedDay)}
            </h2>
            <span className="text-[0.7rem] text-ink-soft">
              {faNumber(selectedInvoices.length)} فاکتور
            </span>
          </div>
          {selectedInvoices.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-soft">
              در این روز فاکتوری در انتظار تحویل وجود ندارد.
            </p>
          ) : (
            <ul className="divide-y divide-plum/6">
              {selectedInvoices.map((invoice) => (
                <InvoiceDeliveryRow key={invoice.id} invoice={invoice} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
