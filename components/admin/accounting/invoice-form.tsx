"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber, toLatinDigits } from "@/lib/format";
import type { Customer, SellableProduct } from "@/lib/accounting/types";
import { PAYMENT_METHOD_LABELS } from "@/lib/accounting/utils";

interface InvoiceFormProps {
  customers: Customer[];
  products: SellableProduct[];
  today: string;
}

interface DraftItem {
  key: string;
  productId: string;
  title: string;
  unit: string;
  quantity: string;
  unitPrice: string;
  discount: string;
}

function makeKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function num(value: string): number {
  const digits = toLatinDigits(value).replace(/[^\d.]/g, "");
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

function emptyItem(): DraftItem {
  return { key: makeKey(), productId: "", title: "", unit: "عدد", quantity: "1", unitPrice: "", discount: "" };
}

export function InvoiceForm({ customers, products, today }: InvoiceFormProps) {
  const router = useRouter();

  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [issueDate, setIssueDate] = useState(today);
  const [note, setNote] = useState("");
  const [discount, setDiscount] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [items, setItems] = useState<DraftItem[]>([emptyItem()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const pickProduct = (key: string, productId: string) => {
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      updateItem(key, { productId: "" });
      return;
    }
    updateItem(key, {
      productId,
      title: product.title,
      unit: product.unit,
      unitPrice: product.salePrice ? String(product.salePrice) : "",
    });
  };

  const subtotal = items.reduce(
    (sum, row) => sum + Math.max(0, Math.round(num(row.quantity) * num(row.unitPrice)) - num(row.discount)),
    0,
  );
  const total = Math.max(0, subtotal - num(discount));
  const remaining = Math.max(0, total - num(paid));

  const submit = async (status: "issued" | "draft") => {
    setError(null);

    if (!customerId && customerName.trim().length < 2) {
      setError("مشتری را انتخاب کنید یا نام مشتری را بنویسید.");
      return;
    }

    const payload = {
      customerId: customerId || null,
      customerName: customerName || "مشتری متفرقه",
      customerPhone,
      issueDate,
      note,
      discount,
      paid,
      method,
      status,
      items: items.map((row) => ({
        productId: row.productId || null,
        title: row.title,
        unit: row.unit,
        quantity: row.quantity,
        unitPrice: row.unitPrice,
        discount: row.discount,
      })),
    };

    setSaving(true);
    try {
      const response = await fetch("/api/admin/accounting/invoices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as
        | { invoice?: { id: string }; error?: string }
        | null;

      if (!response.ok || !data?.invoice) {
        setError(data?.error ?? "ثبت فاکتور ناموفق بود.");
        return;
      }

      router.push(`/admin/accounting/invoices/${data.invoice.id}`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.82rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <h2 className="text-sm font-semibold text-plum-deep">مشتری و تاریخ</h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="invoice-customer" className="label">
              مشتری ثبت‌شده
            </label>
            <select
              id="invoice-customer"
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
              <option value="">— مشتری متفرقه —</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.phone ? ` — ${customer.phone}` : ""}
                </option>
              ))}
            </select>
            <p className="text-[0.68rem] text-ink-soft/70">
              برای مشتری تازه، نام را در کادر بعدی بنویسید. می‌توانید اول از بخش مشتریان
              ثبتش کنید.
            </p>
          </div>

          <div className="field">
            <label htmlFor="invoice-date" className="label">
              تاریخ فاکتور
            </label>
            <input
              id="invoice-date"
              type="date"
              value={issueDate}
              onChange={(event) => setIssueDate(event.target.value)}
              className="input"
              dir="ltr"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="invoice-name" className="label">
              نام مشتری
            </label>
            <input
              id="invoice-name"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              className="input"
              placeholder="مثلاً خانم رضایی"
            />
          </div>

          <div className="field">
            <label htmlFor="invoice-phone" className="label">
              شمارهٔ تماس
            </label>
            <input
              id="invoice-phone"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              className="input"
              dir="ltr"
              placeholder="۰۹۱۲…"
            />
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-plum-deep">اقلام فاکتور</h2>
          <button
            type="button"
            onClick={() => setItems((rows) => [...rows, emptyItem()])}
            className="btn btn-ghost btn-sm"
          >
            + افزودن قلم
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {items.map((row, index) => (
            <div key={row.key} className="rounded-2xl border border-plum/10 bg-cream/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.7rem] text-ink-soft/70">قلم {faNumber(index + 1)}</span>
                <button
                  type="button"
                  onClick={() => setItems((rows) => rows.filter((entry) => entry.key !== row.key))}
                  disabled={items.length === 1}
                  className="text-[0.7rem] text-red-700/70 transition hover:text-red-700 disabled:opacity-30"
                >
                  حذف
                </button>
              </div>

              <div className="mt-2 grid gap-2 md:grid-cols-12">
                <div className="md:col-span-4">
                  <select
                    value={row.productId}
                    onChange={(event) => pickProduct(row.key, event.target.value)}
                    className="select py-2 text-[0.82rem]"
                    aria-label="انتخاب محصول"
                  >
                    <option value="">— دستی —</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.title}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  value={row.title}
                  onChange={(event) => updateItem(row.key, { title: event.target.value })}
                  className="input py-2 text-[0.82rem] md:col-span-3"
                  placeholder="نام قلم"
                  aria-label="نام قلم"
                />

                <input
                  value={row.unit}
                  onChange={(event) => updateItem(row.key, { unit: event.target.value })}
                  className="input py-2 text-[0.82rem] md:col-span-1"
                  placeholder="واحد"
                  aria-label="واحد"
                />

                <input
                  value={row.quantity}
                  onChange={(event) => updateItem(row.key, { quantity: event.target.value })}
                  className="input py-2 text-[0.82rem] md:col-span-1"
                  placeholder="تعداد"
                  dir="ltr"
                  inputMode="decimal"
                  aria-label="تعداد"
                />

                <input
                  value={row.unitPrice}
                  onChange={(event) => updateItem(row.key, { unitPrice: event.target.value })}
                  className="input py-2 text-[0.82rem] md:col-span-2"
                  placeholder="قیمت واحد"
                  dir="ltr"
                  inputMode="numeric"
                  aria-label="قیمت واحد"
                />

                <input
                  value={row.discount}
                  onChange={(event) => updateItem(row.key, { discount: event.target.value })}
                  className="input py-2 text-[0.82rem] md:col-span-1"
                  placeholder="تخفیف"
                  dir="ltr"
                  inputMode="numeric"
                  aria-label="تخفیف ردیف"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">تخفیف و توضیح</h2>
          <div className="mt-4 space-y-4">
            <div className="field">
              <label htmlFor="invoice-discount" className="label">
                تخفیف کل فاکتور (تومان)
              </label>
              <input
                id="invoice-discount"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                className="input"
                dir="ltr"
                inputMode="numeric"
                placeholder="0"
              />
            </div>
            <div className="field">
              <label htmlFor="invoice-note" className="label">
                توضیحات سفارش
              </label>
              <textarea
                id="invoice-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className="textarea"
                rows={4}
                placeholder="تحویل پنجشنبه، بسته‌بندی هدیه…"
              />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-plum/10 bg-lilac-soft/40 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">پرداخت</h2>
          <div className="mt-4 space-y-4">
            <div className="field">
              <label htmlFor="invoice-paid" className="label">
                مبلغ پرداخت‌شده
              </label>
              <input
                id="invoice-paid"
                value={paid}
                onChange={(event) => setPaid(event.target.value)}
                className="input"
                dir="ltr"
                inputMode="numeric"
                placeholder="0"
              />
            </div>
            <div className="field">
              <label htmlFor="invoice-method" className="label">
                روش پرداخت
              </label>
              <select
                id="invoice-method"
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                className="select"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <dl className="space-y-2 rounded-2xl bg-white/70 p-4 text-[0.82rem]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">جمع اقلام</dt>
                <dd className="font-medium text-ink">{faNumber(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">تخفیف</dt>
                <dd className="font-medium text-ink">{faNumber(num(discount))}</dd>
              </div>
              <div className="flex justify-between border-t border-plum/10 pt-2">
                <dt className="font-semibold text-plum-deep">مبلغ نهایی</dt>
                <dd className="font-semibold text-plum-deep">{faNumber(total)} تومان</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">مانده</dt>
                <dd className={remaining > 0 ? "font-medium text-amber-700" : "font-medium text-goose"}>
                  {faNumber(remaining)} تومان
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => submit("issued")}
                disabled={saving}
                className="btn btn-primary btn-sm flex-1"
              >
                {saving ? "در حال ثبت…" : "ثبت و قطعی‌کردن فاکتور"}
              </button>
              <button
                type="button"
                onClick={() => submit("draft")}
                disabled={saving}
                className="btn btn-ghost btn-sm"
              >
                ذخیرهٔ پیش‌نویس
              </button>
            </div>
            <p className="text-[0.68rem] leading-5 text-ink-soft/80">
              پس از قطعی‌شدن، اقلام فاکتور تغییر نمی‌کنند. برای اصلاح، فاکتور را لغو کنید و
              فاکتور تازه بزنید.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
