import { connection } from "next/server";
import Link from "next/link";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { StatusToggle } from "@/components/admin/status-toggle";
import { AttendanceButton } from "@/components/admin/attendance-button";
import { faNumber, formatFaDate } from "@/lib/format";
import { getArchiveStats, listProducts } from "@/lib/products";
import { hasPermission } from "@/lib/auth";
import { requirePage } from "@/lib/admin-access";
import { listInvoices } from "@/lib/accounting/invoices";
import { todayIso, addDaysIso } from "@/lib/accounting/utils";

export default async function AdminDashboardPage() {
  await connection();
  const session = await requirePage();
  const canProducts = hasPermission(session, "products");
  const canOrders = hasPermission(session, "orders");
  const isOwner = session.role === "owner";
  const products = canProducts
    ? await listProducts({
        status: "all",
        includeInactiveCategories: true,
        includeDeleted: true,
      })
    : [];
  const stats = canProducts ? await getArchiveStats() : null;

  const upcomingInvoices = canOrders
    ? await listInvoices({
        status: "undelivered",
        deliveryFrom: todayIso(),
        deliveryTo: addDaysIso(todayIso(), 6),
      })
    : [];
  const upcomingSummary = (() => {
    const map = new Map<string, number>();
    for (const invoice of upcomingInvoices) {
      for (const item of invoice.items) {
        const title = item.title?.trim() || "بدون عنوان";
        map.set(title, (map.get(title) ?? 0) + (Number(item.quantity) || 1));
      }
    }
    return [...map.entries()]
      .map(([title, quantity]) => ({ title, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 8);
  })();

  const cards = stats ? [
    {
      label: "کل محصولات",
      value: stats.total,
      hint: "دستور ثبت‌شده",
      tone: "from-lilac-soft to-white",
      dot: "bg-lilac",
    },
    {
      label: "فعال در ویترین",
      value: stats.active,
      hint: "در حال تولید",
      tone: "from-mint/50 to-white",
      dot: "bg-goose",
    },
    {
      label: "آرشیوی",
      value: stats.archived,
      hint: "خارج از تولید",
      tone: "from-blush/50 to-white",
      dot: "bg-plum",
    },
    {
      label: "فایل رسانه",
      value: stats.media,
      hint: "تصویر و ویدیو",
      tone: "from-sand/70 to-white",
      dot: "bg-plum-deep",
    },
  ] : [];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ADMIN — DEY ATELIER</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            داشبورد آرشیو
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            محصولات را ثبت کنید، وضعیتشان را تغییر دهید و رسانه‌ها را مدیریت کنید.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOwner && (
            <Link href="/admin/attendance" className="btn btn-ghost">
              گزارش تردد
            </Link>
          )}
          <AttendanceButton isOwner={isOwner} userName={session.name} />
          {canProducts && (
            <Link href="/admin/products/new" className="btn btn-primary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              محصول جدید
            </Link>
          )}
        </div>
      </div>

      {!canProducts && (
        <div className="mt-7 rounded-3xl border border-plum/10 bg-white/80 p-5">
          <p className="text-sm leading-7 text-ink-soft">
            با دکمهٔ «کنترل تردد» ساعت ورود و خروج خود را ثبت کنید.
          </p>
        </div>
      )}

      {stats && (
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`rounded-3xl border border-plum/10 bg-gradient-to-br ${card.tone} p-5`}
          >
            <div className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${card.dot}`} />
              <p className="text-[0.72rem] text-ink-soft">{card.label}</p>
            </div>
            <p className="mt-3 text-[2rem] font-semibold leading-none text-plum-deep">
              {faNumber(card.value)}
            </p>
            <p className="mt-2 text-[0.68rem] text-ink-soft/70">{card.hint}</p>
          </div>
        ))}
      </div>
      )}

      {canOrders && (
      <section className="mt-7 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">گزارش تحویل (۷ روز آینده)</h2>
          <Link href="/admin/delivery" className="text-[0.7rem] text-plum hover:underline">
            مشاهدهٔ کامل
          </Link>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <p className="text-[0.72rem] text-ink-soft">
              {faNumber(upcomingInvoices.length)} فاکتور در انتظار تحویل — {faNumber(
                upcomingSummary.reduce((sum, item) => sum + item.quantity, 0),
              )}{" "}
              آیتم
            </p>
            {upcomingSummary.length > 0 ? (
              <ul className="mt-3 divide-y divide-plum/6">
                {upcomingSummary.map((item) => (
                  <li key={item.title} className="flex items-center justify-between gap-3 py-2 text-[0.78rem]">
                    <span className="text-ink">{item.title}</span>
                    <span className="font-semibold text-plum-deep">{faNumber(item.quantity)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[0.78rem] text-ink-soft">در ۷ روز آینده فاکتوری برای تحویل ثبت نشده است.</p>
            )}
          </div>
          <div className="flex items-end justify-end">
            <Link href="/admin/delivery" className="btn btn-primary btn-sm">
              برنامه‌ریزی تحویل
            </Link>
          </div>
        </div>
      </section>
      )}

      {canProducts && (
      <section className="mt-7 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">همهٔ محصولات</h2>
          <span className="text-[0.7rem] text-ink-soft">
            {faNumber(products.length)} ردیف
          </span>
        </div>

        {products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-start">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">محصول</th>
                  <th className="px-4 py-3 text-start font-medium">دسته</th>
                  <th className="px-4 py-3 text-start font-medium">تاریخ پخت</th>
                  <th className="px-4 py-3 text-start font-medium">رسانه</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-end font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {products.map((product) => {
                  const cover = product.media.find((item) => item.type === "image");
                  return (
                    <tr key={product.id} className="group transition hover:bg-cream/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-plum/10 bg-lilac-soft">
                            {cover ? (
                              <img
                                src={cover.url}
                                alt={product.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="grid h-full place-items-center font-display text-sm text-plum/40">
                                D
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[0.84rem] font-semibold text-ink">
                              {product.title}
                              {product.isDeleted && (
                                <span className="ms-2 rounded-full bg-plum/10 px-2 py-0.5 text-[0.62rem] font-normal text-plum/70">
                                  حذف‌شده
                                </span>
                              )}
                            </p>
                            <p dir="ltr" className="truncate text-[0.65rem] text-ink-soft/60">
                              /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-lilac-soft/70 px-2.5 py-1 text-[0.68rem] text-plum-deep">
                          {product.category}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[0.74rem] text-ink-soft">
                        {formatFaDate(product.bakingDate)}
                      </td>
                      <td className="px-4 py-3.5 text-[0.74rem] text-ink-soft">
                        {faNumber(product.media.length)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusToggle
                          productId={product.id}
                          isArchived={product.isArchived}
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={`/products/${product.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-lilac-soft hover:text-plum"
                            aria-label={`مشاهدهٔ ${product.title}`}
                            title="مشاهده در سایت"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                              <circle cx="12" cy="12" r="2.5" />
                            </svg>
                          </a>
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-lilac-soft hover:text-plum"
                            aria-label={`ویرایش ${product.title}`}
                            title="ویرایش"
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          </Link>
                          <DeleteProductButton
                            productId={product.id}
                            title={product.title}
                            deleted={product.isDeleted}
                            compact
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-3xl italic text-plum/25">Empty archive</p>
            <p className="mt-3 text-sm text-ink-soft">
              هنوز محصولی ثبت نشده است. با «محصول جدید» شروع کنید.
            </p>
            <Link href="/admin/products/new" className="btn btn-primary btn-sm mt-5">
              ثبت اولین محصول
            </Link>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
