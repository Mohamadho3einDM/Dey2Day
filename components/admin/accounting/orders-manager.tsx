"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber, formatFaDate, splitUnits } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { CakeOrder, Customer, SellableProduct } from "@/lib/accounting/types";
import {
  DEPOSIT_METHOD_LABELS,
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
  /** Products of the archive, grouped by category in the form. */
  products: SellableProduct[];
  today: string;
}

/** One editable line of the order form; quantity and price stay as text. */
interface FormItem {
  key: string;
  category: string;
  productId: string;
  title: string;
  unit: string;
  quantity: string;
  unitPrice: string;
  layers: string;
  flavor: string;
  weightGrams: string;
}

const CUSTOM_PRODUCT = "__custom__";

/** Delivery clock in 30 minute steps, from 9:00 to 23:30. */
const DELIVERY_TIMES: string[] = Array.from({ length: 30 }, (_, index) => {
  const minutes = 9 * 60 + index * 30;
  const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  return `${hour}:${minute}`;
});

function blankItem(): FormItem {
  return {
    key: crypto.randomUUID(),
    category: "",
    productId: "",
    title: "",
    unit: "عدد",
    quantity: "1",
    unitPrice: "",
    layers: "1",
    flavor: "",
    weightGrams: "",
  };
}

/** Only cake lines ask for tiers. */
function isCake(category: string): boolean {
  return category.trim() === "کیک";
}

function priceFor(product: SellableProduct, unit: string): number {
  const prices = product.unitPrices ?? {};
  if (prices[unit] && prices[unit] > 0) return prices[unit];
  return product.salePrice;
}

function unitsFor(product: SellableProduct | undefined): string[] {
  return product ? splitUnits(product.unit) : [];
}

function lineTotal(item: FormItem): number {
  return (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
}

/** Thousands separators for a money input, e.g. 1500000 becomes 1,500,000. */
function moneyText(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function OrdersManager({
  orders,
  customers,
  categories,
  products,
  today,
}: OrdersManagerProps) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [items, setItems] = useState<FormItem[]>([blankItem()]);
  const [sameRecipient, setSameRecipient] = useState(true);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [cakeText, setCakeText] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [discount, setDiscount] = useState("");
  const [withTax, setWithTax] = useState(false);
  const [deposit, setDeposit] = useState("");
  const [depositMethod, setDepositMethod] = useState("cash");
  const [carryPrevious, setCarryPrevious] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const subtotal = items.reduce((sum, item) => sum + lineTotal(item), 0);
  const discountAmount = Math.min(Number(discount) || 0, subtotal);
  const total = Math.max(0, subtotal - discountAmount);
  /** Tax is 10 percent of the order amount after discount. */
  const taxAmount = withTax ? Math.round(total * 0.1) : 0;
  const grandTotal = total + taxAmount;
  /** The cake text only makes sense when at least one line is a cake. */
  const hasCake = items.some((item) => isCake(item.category));
  /** Newest registrations first so a just-saved order appears at the top. */
  const sortedOrders = [...orders].sort(
    (a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "") || b.number - a.number,
  );
  const selectedCustomer = customers.find((entry) => entry.id === customerId) ?? null;

  const patchItem = (key: string, patch: Partial<FormItem>) => {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  };

  const changeCategory = (key: string, category: string) => {
    patchItem(key, { category, productId: "", title: "", unit: "عدد", unitPrice: "" });
  };

  const changeProduct = (key: string, productId: string) => {
    if (productId === CUSTOM_PRODUCT) {
      patchItem(key, { productId: CUSTOM_PRODUCT, title: "", unit: "عدد", unitPrice: "" });
      return;
    }
    const product = products.find((entry) => entry.id === productId);
    const initialUnit = product ? splitUnits(product.unit)[0] ?? "عدد" : "عدد";
    const initialPrice = product ? priceFor(product, initialUnit) : 0;
    patchItem(key, {
      productId,
      title: product?.title ?? "",
      unit: initialUnit,
      unitPrice: initialPrice > 0 ? String(initialPrice) : "",
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const previousDebt =
        selectedCustomer && selectedCustomer.balance > 0 ? selectedCustomer.balance : 0;
      const depositAmount = Number(deposit) || 0;
      if (previousDebt > 0 && depositAmount < previousDebt) {
        setError(
          `بیعانه باید دست‌کم بدهی قبلی مشتری (${formatMoney(previousDebt)} تومان) را تسویه کند.`,
        );
        setBusy(false);
        return;
      }
      if (depositAmount > grandTotal) {
        setError("بیعانه نمی‌تواند از مبلغ کل سفارش بیشتر باشد.");
        setBusy(false);
        return;
      }

      const response = await fetch("/api/admin/accounting/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customerId: customerId || null,
          customerName,
          customerPhone,
          recipientName: sameRecipient ? customerName : recipientName,
          recipientPhone: sameRecipient ? customerPhone : recipientPhone,
          items: items.map((item) => ({
            productId:
              item.productId && item.productId !== CUSTOM_PRODUCT ? item.productId : null,
            category: item.category,
            title: item.title,
            unit: item.unit,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            layers: isCake(item.category) ? item.layers : 0,
            flavor: isCake(item.category) ? item.flavor : "",
            weightGrams: isCake(item.category) ? item.weightGrams : "",
          })),
          cakeText: hasCake ? cakeText : "",
          deliveryDate,
          deliveryTime,
          discount,
          withTax,
          deposit,
          depositMethod,
          carryPrevious,
          note,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت سفارش ناموفق بود.");
        return;
      }

      setNotice("سفارش ثبت شد.");
      setItems([blankItem()]);
      setCakeText("");
      setDiscount("");
      setDeposit("");
      setDepositMethod("cash");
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
          برای کیک تولد و سفارش‌های خاص. هر تعداد محصول را در یک سفارش ثبت کنید. سفارش از
          فاکتور جدا می‌ماند و هر وقت خواستید به فاکتور تبدیل می‌شود.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                  <option key={customer.id} value={customer.id} disabled={customer.isDeleted}>
                    {customer.name}
                    {customer.isDeleted ? " (حذف‌شده)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="label">
                {selectedCustomer && selectedCustomer.balance < 0
                  ? "بستانکاری باقی‌مانده"
                  : "بدهی باقی‌مانده"}
              </span>
              <p
                className={`rounded-xl border border-plum/10 bg-white px-3 py-2 text-[0.85rem] font-semibold ${
                  !selectedCustomer || selectedCustomer.balance === 0
                    ? "text-ink"
                    : selectedCustomer.balance > 0
                      ? "text-amber-700"
                      : "text-goose"
                }`}
              >
                {!selectedCustomer || selectedCustomer.balance === 0
                  ? "تسویه"
                  : formatMoney(Math.abs(selectedCustomer.balance))}
              </p>
              {selectedCustomer && selectedCustomer.balance > 0 && (
                <label className="mt-2 flex items-start gap-2 text-[0.68rem] leading-5 text-ink-soft">
                  <input
                    type="checkbox"
                    checked={carryPrevious}
                    onChange={(event) => setCarryPrevious(event.target.checked)}
                    className="mt-0.5 size-4 rounded border-plum/30"
                  />
                  این بدهی روی فاکتور این سفارش بیاید و با آن تسویه شود. اگر تیک را بردارید،
                  بدهی جدا می‌ماند و بعداً از گزارش‌ها پرداخت می‌شود.
                </label>
              )}
              {selectedCustomer && selectedCustomer.balance < 0 && (
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  بستانکاری در حساب مشتری می‌ماند و از گزارش‌ها پرداخت می‌شود.
                </p>
              )}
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
                inputMode="tel"
                placeholder="09120000000"
                required
              />
            </div>
          </div>

          <div className="rounded-2xl border border-plum/10 bg-lilac-soft/25 p-3.5">
            <label className="flex items-center gap-2 text-[0.76rem] text-ink-soft">
              <input
                type="checkbox"
                checked={sameRecipient}
                onChange={(event) => setSameRecipient(event.target.checked)}
                className="size-4 rounded border-plum/30"
              />
              تحویل‌گیرنده خود مشتری است
            </label>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="field">
                <label htmlFor="o-recipient" className="label">
                  نام تحویل‌گیرنده
                </label>
                <input
                  id="o-recipient"
                  value={sameRecipient ? customerName : recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  readOnly={sameRecipient}
                  className="input"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="o-recipient-phone" className="label">
                  موبایل تحویل‌گیرنده
                </label>
                <input
                  id="o-recipient-phone"
                  value={sameRecipient ? customerPhone : recipientPhone}
                  onChange={(event) => setRecipientPhone(event.target.value)}
                  readOnly={sameRecipient}
                  className="input"
                  dir="ltr"
                  inputMode="tel"
                  placeholder="09120000000"
                  required
                />
              </div>
            </div>
            <p className="mt-2 text-[0.66rem] leading-5 text-ink-soft/70">
              اگر شخص دیگری سفارش را تحویل می‌گیرد، تیک را بردارید و اطلاعات او را بنویسید.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[0.8rem] font-semibold text-plum-deep">محصول‌های سفارش</h3>
              <button
                type="button"
                onClick={() => setItems((current) => [...current, blankItem()])}
                className="rounded-xl border border-plum/20 px-3 py-1.5 text-[0.74rem] text-plum hover:bg-lilac-soft"
              >
                + افزودن محصول
              </button>
            </div>

            {items.map((item, index) => {
              const categoryProducts = products.filter(
                (product) => product.category === item.category,
              );
              const custom = item.productId === CUSTOM_PRODUCT;
              const showNameInput = item.category === "" || categoryProducts.length === 0 || custom;

              return (
                <div
                  key={item.key}
                  className="rounded-2xl border border-plum/10 bg-lilac-soft/25 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[0.72rem] font-semibold text-plum/80">
                      قلم {faNumber(index + 1)}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setItems((current) =>
                            current.filter((entry) => entry.key !== item.key),
                          )
                        }
                        className="rounded-lg px-2 py-1 text-[0.7rem] text-red-700/70 hover:bg-red-50"
                      >
                        حذف
                      </button>
                    )}
                  </div>

                  <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="field">
                      <label className="label">دسته‌بندی</label>
                      <select
                        value={item.category}
                        onChange={(event) => changeCategory(item.key, event.target.value)}
                        className="select"
                      >
                        <option value="">— محصول تازه خارج از منو —</option>
                        {categories.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label className="label">محصول</label>
                      {categoryProducts.length > 0 && !custom ? (
                        <select
                          value={item.productId}
                          onChange={(event) => changeProduct(item.key, event.target.value)}
                          className="select"
                          required
                        >
                          <option value="">— انتخاب محصول —</option>
                          {categoryProducts.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.title} — {formatMoney(product.salePrice)}
                            </option>
                          ))}
                          <option value={CUSTOM_PRODUCT}>— محصول دیگر خارج از منو —</option>
                        </select>
                      ) : (
                        <input
                          value={item.title}
                          onChange={(event) =>
                            patchItem(item.key, { title: event.target.value })
                          }
                          className="input"
                          placeholder="نام محصول تازه"
                          required
                        />
                      )}
                      {custom && categoryProducts.length > 0 && (
                        <input
                          value={item.title}
                          onChange={(event) =>
                            patchItem(item.key, { title: event.target.value })
                          }
                          className="input mt-2"
                          placeholder="نام محصول تازه"
                          required
                        />
                      )}
                    </div>

                    <div className="field">
                      <label className="label">واحد</label>
                      {(() => {
                        const product = products.find((entry) => entry.id === item.productId);
                        const list = unitsFor(product);
                        if (list.length > 1) {
                          return (
                            <select
                              value={item.unit}
                              onChange={(event) => {
                                const nextUnit = event.target.value;
                                const nextPrice = product ? priceFor(product, nextUnit) : 0;
                                patchItem(item.key, {
                                  unit: nextUnit,
                                  unitPrice: nextPrice > 0 ? String(nextPrice) : item.unitPrice,
                                });
                              }}
                              className="select"
                            >
                              {list.map((unit) => (
                                <option key={unit} value={unit}>
                                  {unit}
                                </option>
                              ))}
                            </select>
                          );
                        }
                        return (
                          <input
                            value={item.unit}
                            onChange={(event) =>
                              patchItem(item.key, { unit: event.target.value })
                            }
                            className="input"
                            placeholder="عدد"
                          />
                        );
                      })()}
                    </div>

                    <div className="field">
                      <label className="label">تعداد</label>
                      <input
                        value={item.quantity}
                        onChange={(event) =>
                          patchItem(item.key, { quantity: event.target.value })
                        }
                        className="input"
                        dir="ltr"
                        inputMode="numeric"
                        required
                      />
                    </div>

                    <div className="field">
                      <label className="label">قیمت واحد (تومان)</label>
                      <input
                        value={moneyText(item.unitPrice)}
                        onChange={(event) =>
                          patchItem(item.key, { unitPrice: digitsOnly(event.target.value) })
                        }
                        className="input"
                        dir="ltr"
                        inputMode="numeric"
                        placeholder="0"
                        required
                      />
                    </div>

                    {isCake(item.category) && (
                      <>
                        <div className="field">
                          <label className="label">تعداد طبقات</label>
                          <input
                            value={item.layers}
                            onChange={(event) =>
                              patchItem(item.key, { layers: event.target.value })
                            }
                            className="input"
                            dir="ltr"
                            inputMode="numeric"
                            required
                          />
                        </div>

                        <div className="field">
                          <label className="label">طعم</label>
                          <input
                            value={item.flavor}
                            onChange={(event) =>
                              patchItem(item.key, { flavor: event.target.value })
                            }
                            className="input"
                            placeholder="شکلات و فندق"
                            required
                          />
                        </div>

                        <div className="field">
                          <label className="label">وزن (گرم)</label>
                          <input
                            value={item.weightGrams}
                            onChange={(event) =>
                              patchItem(item.key, { weightGrams: event.target.value })
                            }
                            className="input"
                            dir="ltr"
                            inputMode="numeric"
                            placeholder="1500"
                            required
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <p className="mt-2 text-[0.66rem] leading-5 text-ink-soft/70">
                    {item.category === ""
                      ? "محصول خارج از منو را با نام و قیمت خودش ثبت کنید."
                      : categoryProducts.length === 0
                        ? "در این دسته محصولی ثبت نشده است؛ نام محصول تازه را بنویسید."
                        : "محصول را از همین دسته انتخاب کنید."}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              <select
                id="o-time"
                value={deliveryTime}
                onChange={(event) => setDeliveryTime(event.target.value)}
                className="select"
                dir="ltr"
                required
              >
                <option value="">— انتخاب ساعت —</option>
                {DELIVERY_TIMES.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="label">جمع سفارش</span>
              <p className="rounded-xl border border-plum/10 bg-white px-3 py-2 text-[0.85rem] font-semibold text-plum-deep">
                {formatMoney(subtotal)}
              </p>
              <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                از تعداد × قیمت واحد هر قلم حساب می‌شود.
              </p>
            </div>

            <div className="field">
              <label htmlFor="o-discount" className="label">
                تخفیف (تومان)
              </label>
              <input
                id="o-discount"
                value={moneyText(discount)}
                onChange={(event) => setDiscount(digitsOnly(event.target.value))}
                className="input"
                dir="ltr"
                inputMode="numeric"
                placeholder="0"
                required
              />
              <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                به فاکتور همین سفارش منتقل می‌شود.
              </p>
            </div>

            <div className="field">
              <span className="label">مالیات</span>
              <label className="flex items-start gap-2 rounded-xl border border-plum/10 bg-white px-3 py-2 text-[0.76rem] leading-5 text-ink-soft">
                <input
                  type="checkbox"
                  checked={withTax}
                  onChange={(event) => setWithTax(event.target.checked)}
                  className="mt-0.5 size-4 rounded border-plum/30"
                />
                <span>
                  سفارش با مالیات ۱۰٪ ثبت شود. فاکتور این سفارش هم با همین مالیات ساخته
                  می‌شود.
                </span>
              </label>
              {withTax && (
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  مالیات: {formatMoney(taxAmount)}
                </p>
              )}
            </div>

            <div className="field">
              <span className="label">مبلغ نهایی</span>
              <p className="rounded-xl border border-plum/10 bg-white px-3 py-2 text-[0.85rem] font-semibold text-plum-deep">
                {formatMoney(grandTotal)}
              </p>
              <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                جمع سفارش منهای تخفیف، به‌همراه مالیات.
              </p>
            </div>

            {hasCake && (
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
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="o-deposit" className="label">
                بیعانه (تومان)
              </label>
              <input
                id="o-deposit"
                value={moneyText(deposit)}
                onChange={(event) => setDeposit(digitsOnly(event.target.value))}
                className="input"
                dir="ltr"
                inputMode="numeric"
                placeholder="0"
                required
              />
              {selectedCustomer && selectedCustomer.balance > 0 && (
                <p className="text-[0.66rem] leading-5 text-amber-700">
                  بیعانه باید دست‌کم بدهی قبلی مشتری ({formatMoney(selectedCustomer.balance)} تومان) را تسویه کند.
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="o-deposit-method" className="label">
                روش پرداخت بیعانه
              </label>
              <select
                id="o-deposit-method"
                value={depositMethod}
                onChange={(event) => setDepositMethod(event.target.value)}
                className="select"
              >
                {Object.entries(DEPOSIT_METHOD_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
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
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
            {sortedOrders.map((order) => (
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
                      {" — ثبت‌کننده: "}
                      {order.createdByName || "—"}
                    </p>
                    <p className="mt-1 text-[0.74rem] text-ink-soft">
                      {order.customerName}
                      {order.customerPhone ? ` — ${order.customerPhone}` : ""} — تحویل{" "}
                      {formatFaDate(order.deliveryDate)}
                      {order.deliveryTime ? `، ساعت ${order.deliveryTime}` : ""}
                    </p>
                    {order.recipientName && order.recipientName !== order.customerName && (
                      <p className="mt-1 text-[0.74rem] text-ink-soft">
                        تحویل‌گیرنده: {order.recipientName}
                        {order.recipientPhone ? ` — ${order.recipientPhone}` : ""}
                      </p>
                    )}
                    <ul className="mt-1 space-y-0.5">
                      {order.items.map((item, index) => (
                        <li
                          key={`${order.id}-${index}`}
                          className="text-[0.72rem] text-ink-soft/90"
                        >
                          {faNumber(item.quantity)} × {item.title}
                          {item.layers > 0 ? ` — ${faNumber(item.layers)} طبقه` : ""}
                          {item.flavor ? ` — ${item.flavor}` : ""}
                          {item.weightGrams ? ` — ${faNumber(item.weightGrams)} گرم` : ""}
                          {item.unitPrice > 0 ? ` — ${formatMoney(item.unitPrice)}` : ""}
                        </li>
                      ))}
                    </ul>
                    {order.cakeText && (
                      <p className="mt-1 text-[0.7rem] text-ink-soft/80">
                        متن کیک: {order.cakeText}
                      </p>
                    )}
                    {order.note && (
                      <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft/80">{order.note}</p>
                    )}
                    <p className="mt-1.5 text-[0.74rem] text-ink-soft">
                      توافق: {formatMoney(order.agreedPrice)}
                      {order.discount > 0 ? ` — تخفیف: ${formatMoney(order.discount)}` : ""}
                      {order.withTax
                        ? ` — مالیات ۱۰٪: ${formatMoney(Math.round(order.agreedPrice * 0.1))}`
                        : ""}
                      {" "}— بیعانه:{" "}
                      {formatMoney(order.deposit)}
                      {order.deposit > 0
                        ? ` (${DEPOSIT_METHOD_LABELS[order.depositMethod] ?? order.depositMethod})`
                        : ""}{" "}
                      — مانده:{" "}
                      {formatMoney(
                        Math.max(
                          0,
                          order.agreedPrice +
                            (order.withTax ? Math.round(order.agreedPrice * 0.1) : 0) -
                            order.deposit,
                        ),
                      )}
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
