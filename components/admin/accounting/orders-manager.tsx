"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { CakeOrder, Customer } from "@/lib/accounting/types";
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  formatMoney,
} from "@/lib/accounting/utils";

interface OrdersManagerProps {
  orders: CakeOrder[];
  customers: Customer[];
  /** Product category names, used as the order type. */
  categories: string[];
  today: string;
}

export function OrdersManager({ orders, customers, categories, today }: OrdersManagerProps) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [flavor, setFlavor] = useState("");
  const [weightGrams, setWeightGrams] = useState("");
  const [layers, setLayers] = useState("1");
  const [cakeText, setCakeText] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [agreedPrice, setAgreedPrice] = useState("");
  const [deposit, setDeposit] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/accounting/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customerId: customerId || null,
          customerName,
          customerPhone,
          category,
          title: category || title,
          flavor,
          weightGrams,
          layers,
          cakeText,
          deliveryDate,
          deliveryTime,
          agreedPrice,
          deposit,
          note,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت سفارش ناموفق بود.");
        return;
      }

      setNotice("سفارش ثبت شد.");
      setTitle("");
      setCategory("");
      setFlavor("");
      setCakeText("");
      setAgreedPrice("");
      setDeposit("");
      setWeightGrams("");
      setNote("");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (order: CakeOrder, status: string) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/orders/${order.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        setError("تغییر وضعیت ناموفق بود.");
        return;
      }
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const convert = async (order: CakeOrder) => {
    if (!window.confirm(`برای سفارش ${order.number} فاکتور فروش ساخته شود؟`)) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/orders/${order.id}/invoice`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => null)) as
        | { invoiceNumber?: number; error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "ساخت فاکتور ناموفق بود.");
        return;
      }
      setNotice(`فاکتور شمارهٔ ${faNumber(data?.invoiceNumber ?? 0)} ساخته شد.`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (order: CakeOrder) => {
    if (!window.confirm(`سفارش ${order.number} حذف شود؟`)) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/orders/${order.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("حذف سفارش ناموفق بود.");
        return;
      }
      setNotice("سفارش حذف شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <h2 className="text-sm font-semibold text-plum-deep">سفارش سفارشی تازه</h2>
        <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
          برای کیک تولد و سفارش‌های خاص. سفارش از فاکتور جدا می‌ماند و هر وقت خواستید به
          فاکتور تبدیل می‌شود.
        </p>

        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="field">
            <label htmlFor="o-customer" className="label">
              مشتری ثبت‌شده
            </label>
            <select
              id="o-customer"
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                const found = customers.find((entry) => entry.id === event.target.value);
                if (found) {
                  setCustomerName(found.name);
                  setCustomerPhone(found.phone);
                }
              }}
              className="select"
            >
              <option value="">— مشتری تازه —</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="o-name" className="label">
              نام مشتری
            </label>
            <input
              id="o-name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              className="input"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="o-phone" className="label">
              موبایل
            </label>
            <input
              id="o-phone"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              className="input"
              dir="ltr"
            />
          </div>

          <div className="field">
            <label htmlFor="o-category" className="label">
              نوع سفارش
            </label>
            <select
              id="o-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="select"
            >
              <option value="">— محصول تازه خارج از منو —</option>
              {categories.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <p className="text-[0.66rem] leading-5 text-ink-soft/70">
              از دسته‌بندی محصولات خوانده می‌شود. اگر سفارش در منو نیست، همین‌جا محصول تازه
              را ثبت کنید.
            </p>
          </div>

          {category === "" && (
            <div className="field">
              <label htmlFor="o-title" className="label">
                نام محصول تازه
              </label>
              <input
                id="o-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="input"
                placeholder="کیک تولد شکلاتی"
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="o-flavor" className="label">
              طعم
            </label>
            <input
              id="o-flavor"
              value={flavor}
              onChange={(event) => setFlavor(event.target.value)}
              className="input"
              placeholder="شکلات و فندق"
            />
          </div>

          <div className="field">
            <label htmlFor="o-weight" className="label">
              وزن (گرم)
            </label>
            <input
              id="o-weight"
              value={weightGrams}
              onChange={(event) => setWeightGrams(event.target.value)}
              className="input"
              dir="ltr"
              inputMode="numeric"
              placeholder="1500"
            />
          </div>

          <div className="field">
            <label htmlFor="o-layers" className="label">
              تعداد طبقات
            </label>
            <input
              id="o-layers"
              value={layers}
              onChange={(event) => setLayers(event.target.value)}
              className="input"
              dir="ltr"
              inputMode="numeric"
            />
          </div>

          <div className="field">
            <label htmlFor="o-date" className="label">
              تاریخ تحویل
            </label>
            <JalaliDatePicker
              id="o-date"
              value={deliveryDate}
              onChange={setDeliveryDate}
            />
            <p className="text-[0.66rem] leading-5 text-ink-soft/70">تقویم شمسی.</p>
          </div>

          <div className="field">
            <label htmlFor="o-time" className="label">
              ساعت تحویل
            </label>
            <input
              id="o-time"
              value={deliveryTime}
              onChange={(event) => setDeliveryTime(event.target.value)}
              className="input"
              dir="ltr"
              placeholder="17:30"
            />
          </div>

          <div className="field lg:col-span-2">
            <label htmlFor="o-text" className="label">
              متن روی کیک
            </label>
            <input
              id="o-text"
              value={cakeText}
              onChange={(event) => setCakeText(event.target.value)}
              className="input"
              placeholder="تولدت مبارک، سارا"
            />
          </div>

          <div className="field">
            <label htmlFor="o-price" className="label">
              مبلغ توافق‌شده (تومان)
            </label>
            <input
              id="o-price"
              value={agreedPrice}
              onChange={(event) => setAgreedPrice(event.target.value)}
              className="input"
              dir="ltr"
              inputMode="numeric"
            />
          </div>

          <div className="field">
            <label htmlFor="o-deposit" className="label">
              بیعانه (تومان)
            </label>
            <input
              id="o-deposit"
              value={deposit}
              onChange={(event) => setDeposit(event.target.value)}
              className="input"
              dir="ltr"
              inputMode="numeric"
            />
          </div>

          <div className="field lg:col-span-3">
            <label htmlFor="o-note" className="label">
              توضیحات ظاهری و سفارش
            </label>
            <textarea
              id="o-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="textarea"
              rows={3}
              placeholder="رنگ گل‌ها، طرح، حساسیت غذایی…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-3">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "در حال ثبت…" : "ثبت سفارش"}
            </button>
            <span className="text-[0.7rem] text-ink-soft/80">
              تاریخ سفارش هنگام ثبت، خودکار امروز ثبت می‌شود.
            </span>
          </div>
        </form>

        {(error || notice) && (
          <p
            role="alert"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-[0.78rem] leading-6 ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-goose/30 bg-mint/40 text-plum-deep"
            }`}
          >
            {error ?? notice}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex items-center justify-between border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">سفارش‌ها</h2>
          <span className="text-[0.7rem] text-ink-soft">{faNumber(orders.length)} سفارش</span>
        </div>

        {orders.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">سفارشی ثبت نشده است.</p>
        ) : (
          <ul className="divide-y divide-plum/6">
            {orders.map((order) => (
              <li key={order.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[0.88rem] font-semibold text-ink">
                      <span className="text-plum/60">#{faNumber(order.number)}</span>
                      {order.title}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.62rem] ${
                          ORDER_STATUS_TONES[order.status] ?? "bg-plum/10 text-plum/70"
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                    </p>
                    <p className="mt-1 text-[0.7rem] text-ink-soft/80">
                      تاریخ سفارش: {formatFaDate(order.orderDate || order.createdAt.slice(0, 10))}
                    </p>
                    <p className="mt-1 text-[0.74rem] text-ink-soft">
                      {order.customerName}
                      {order.customerPhone ? ` — ${order.customerPhone}` : ""} — تحویل{" "}
                      {formatFaDate(order.deliveryDate)}
                      {order.deliveryTime ? `، ساعت ${order.deliveryTime}` : ""}
                    </p>
                    <p className="mt-1 text-[0.7rem] text-ink-soft/80">
                      {[
                        order.flavor,
                        order.weightGrams ? `${faNumber(order.weightGrams)} گرم` : "",
                        `${faNumber(order.layers)} طبقه`,
                        order.cakeText ? `متن: ${order.cakeText}` : "",
                      ]
                        .filter(Boolean)
                        .join(" — ")}
                    </p>
                    {order.note && (
                      <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft/80">{order.note}</p>
                    )}
                    <p className="mt-1.5 text-[0.74rem] text-ink-soft">
                      توافق: {formatMoney(order.agreedPrice)} — بیعانه:{" "}
                      {formatMoney(order.deposit)} — مانده:{" "}
                      {formatMoney(Math.max(0, order.agreedPrice - order.deposit))}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={order.status}
                      onChange={(event) => changeStatus(order, event.target.value)}
                      className="select w-auto py-1.5 text-[0.75rem]"
                      aria-label="وضعیت سفارش"
                      disabled={busy}
                    >
                      {ORDER_STATUS_FLOW.map((status) => (
                        <option key={status} value={status}>
                          {ORDER_STATUS_LABELS[status]}
                        </option>
                      ))}
                      <option value="canceled">{ORDER_STATUS_LABELS.canceled}</option>
                    </select>

                    {order.invoiceNumber ? (
                      <Link
                        href={`/admin/accounting/invoices/${order.invoiceId}`}
                        className="rounded-xl border border-plum/15 px-3 py-1.5 text-[0.72rem] text-plum hover:bg-lilac-soft"
                      >
                        فاکتور {faNumber(order.invoiceNumber)}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => convert(order)}
                        disabled={busy || order.agreedPrice <= 0}
                        className="rounded-xl border border-plum/15 px-3 py-1.5 text-[0.72rem] text-plum hover:bg-lilac-soft disabled:opacity-40"
                      >
                        تبدیل به فاکتور
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => remove(order)}
                      disabled={busy}
                      className="rounded-lg px-2 py-1 text-[0.7rem] text-red-700/70 hover:bg-red-50"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
