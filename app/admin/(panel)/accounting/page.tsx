import Link from "next/link";
import { faNumber, formatFaDate } from "@/lib/format";
import { listInvoices } from "@/lib/accounting/invoices";
import { getOverview, getMonthlySales, monthLabel } from "@/lib/accounting/reports";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_TONES,
  todayIso,
  formatMoney,
} from "@/lib/accounting/utils";
import { requirePage } from "@/lib/admin-access";

export const dynamic = "force-dynamic";

export default async function AccountingDashboardPage() {
  await requirePage("reports");
  const today = todayIso();
  const [overview, invoices, pendingDelivery, months] = await Promise.all([
    getOverview(),
    listInvoices({ limit: 6 }),
    listInvoices({ status: "undelivered", limit: 5 }),
    getMonthlySales(6),
  ]);
  pendingDelivery.sort((a, b) => {
    const left = `${a.deliveryDate || "9999-12-31"} ${a.deliveryTime || ""}`;
    const right = `${b.deliveryDate || "9999-12-31"} ${b.deliveryTime || ""}`;
    return left.localeCompare(right);
  });

  const cards = [
    {
      label: "فروش امروز",
      value: formatMoney(overview.todaySales),
      hint: `${faNumber(overview.todaySalesCount)} فاکتور`,
      tone: "from-lilac-soft to-white",
    },
    {
      label: "تحویل‌های امروز",
      value: faNumber(overview.todayOrders),
      hint: "فاکتور در انتظار تحویل",
      tone: "from-mint/50 to-white",
    },
    {
      label: "مطالبات مشتریان",
      value: formatMoney(overview.receivables),
      hint: "ماندهٔ فاکتورهای باز",
      tone: "from-amber-100/70 to-white",
    },
    {
      label: "هزینه‌های امروز",
      value: formatMoney(overview.todayExpenses),
      hint: `سود تقریبی ماه: ${formatMoney(overview.monthProfit)}`,
      tone: "from-blush/50 to-white",
    },
  ];

  const quickLinks = [
    { href: "/admin/accounting/invoices/new", label: "فاکتور جدید" },
    { href: "/admin/accounting/payments", label: "ثبت دریافت" },
    { href: "/admin/accounting/expenses", label: "ثبت هزینه" },
    { href: "/admin/accounting/warehouse", label: "انبار" },
    { href: "/admin/accounting/reports", label: "گزارش‌ها" },
  ];

  const maxMonth = Math.max(...months.map((row) => row.total), 1);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ACCOUNTING — DEY ATELIER</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            حسابداری کارگاه
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            فروش، دریافت، هزینه و تحویل‌ها — همه در یک جا.
          </p>
        </div>
        <Link href="/admin/accounting/invoices/new" className="btn btn-primary">
          فاکتور جدید
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`rounded-3xl border border-plum/10 bg-gradient-to-br ${card.tone} p-5`}
          >
            <p className="text-[0.72rem] text-ink-soft">{card.label}</p>
            <p className="mt-3 text-[1.35rem] font-semibold leading-tight text-plum-deep">
              {card.value}
            </p>
            <p className="mt-2 text-[0.68rem] text-ink-soft/70">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-full border border-plum/15 bg-white/70 px-4 py-2 text-[0.78rem] text-plum-deep transition hover:bg-white hover:text-plum"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/70 p-5">
        <h2 className="text-sm font-semibold text-plum-deep">راهنمای کوتاه</h2>
        <ol className="mt-3 space-y-2 text-[0.78rem] leading-6 text-ink-soft">
          <li>
            <span className="font-medium text-ink">۱.</span> مشتری ثابت را یک بار در
            «مشتریان» ثبت کنید؛ خودش یک کد اختصاصی مثل C-1001 می‌گیرد.
          </li>
          <li>
            <span className="font-medium text-ink">۲.</span> هر قلم کالا را از «محصول جدید»
            با قیمت فروش و واحد ثبت کنید؛ محصول فعال بدون قیمت ذخیره نمی‌شود.
          </li>
          <li>
            <span className="font-medium text-ink">۳.</span> در «فاکتور جدید» مشتری را
            انتخاب کنید، اقلام را بیاورید و فاکتور را قطعی کنید. قیمت هر قلم در همان
            فاکتور نگه داشته می‌شود.
          </li>
          <li>
            <span className="font-medium text-ink">۴.</span> فاکتور را ثبت کنید، سپس در صفحهٔ
            فاکتور آن را «صادر» و بعد از تحویل «تحویل‌شده» کنید. از دکمهٔ «چاپ فاکتور» نسخهٔ A4
            بگیرید. فاکتور ثبت‌شده ویرایش نمی‌شود؛ برای اصلاح، لغو و فاکتور تازه صادر کنید.
          </li>
        </ol>
      </section>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
          <div className="flex items-center justify-between border-b border-plum/8 px-5 py-4">
            <h2 className="text-sm font-semibold text-plum-deep">آخرین فاکتورها</h2>
            <Link href="/admin/accounting/invoices" className="text-[0.72rem] text-plum hover:underline">
              همهٔ فاکتورها
            </Link>
          </div>

          {invoices.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-soft">
              هنوز فاکتوری صادر نشده است.
            </p>
          ) : (
            <ul className="divide-y divide-plum/6">
              {invoices.map((invoice) => (
                <li key={invoice.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[0.84rem] font-medium text-ink">
                      <span className="text-plum/60">#{faNumber(invoice.number)}</span>{" "}
                      {invoice.customerName}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-ink-soft">
                      {formatFaDate(invoice.issueDate)} — {formatMoney(invoice.total)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/accounting/invoices/${invoice.id}`}
                    className="shrink-0 text-[0.72rem] text-plum hover:underline"
                  >
                    مشاهده
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">فروش شش ماه اخیر</h2>
          <ul className="mt-4 space-y-3">
            {months.map((row) => (
              <li key={row.month}>
                <div className="flex items-center justify-between text-[0.72rem] text-ink-soft">
                  <span>{monthLabel(row.month)}</span>
                  <span>{faNumber(row.total)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-plum/10">
                  <div
                    className="h-full rounded-full bg-plum/70"
                    style={{ width: `${Math.max(2, (row.total / maxMonth) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex items-center justify-between border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">فاکتورهای در انتظار تحویل</h2>
          <Link href="/admin/delivery" className="text-[0.72rem] text-plum hover:underline">
            گزارش تحویل
          </Link>
        </div>

        {pendingDelivery.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">فاکتوری در انتظار تحویل نیست.</p>
        ) : (
          <ul className="divide-y divide-plum/6">
            {pendingDelivery.map((invoice) => {
              const late = invoice.deliveryDate !== "" && invoice.deliveryDate < today;
              return (
                <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="text-[0.84rem] text-ink">
                      <span className="text-plum/60">#{faNumber(invoice.number)}</span>{" "}
                      {invoice.customerName}
                    </p>
                    <p className={`mt-0.5 text-[0.68rem] ${late ? "text-red-700" : "text-ink-soft"}`}>
                      {invoice.deliveryDate
                        ? `تحویل ${formatFaDate(invoice.deliveryDate)}`
                        : "بدون تاریخ تحویل"}
                      {invoice.deliveryTime ? `، ${invoice.deliveryTime}` : ""}
                      {late ? " — عقب‌افتاده" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[0.66rem] ${
                        INVOICE_STATUS_TONES[invoice.status] ?? "bg-lilac-soft text-plum-deep"
                      }`}
                    >
                      {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}
                    </span>
                    <Link
                      href={`/admin/accounting/invoices/${invoice.id}`}
                      className="text-[0.72rem] text-plum hover:underline"
                    >
                      مشاهده
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
