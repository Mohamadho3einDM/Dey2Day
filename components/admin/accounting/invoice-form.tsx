"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDate, splitUnits, toLatinDigits } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { Customer, SellableProduct, SourceCard } from "@/lib/accounting/types";
import {
  INVOICE_FIELD_GROUP_LABELS,
  INVOICE_TYPES,
  invoiceTaxEnabled,
  invoiceTypeDef,
  normalizeInvoiceDetails,
  type InvoiceFieldDef,
  type InvoiceTypeId,
} from "@/lib/accounting/invoice-types";
import {
  CUSTOMER_KIND_LABELS,
  DELIVERY_TIMES,
  PAYMENT_METHOD_LABELS,
  formatMoney,
} from "@/lib/accounting/utils";

interface InvoiceFormProps {
  customers: Customer[];
  products: SellableProduct[];
  cards?: SourceCard[];
  /** Active product category names, used as the item category. */
  categories: string[];
  today: string;
}

interface DraftItem {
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

function makeKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function num(value: string): number {
  const digits = toLatinDigits(value).replace(/[^\d.]/g, "");
  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

function emptyItem(): DraftItem {
  return {
    key: makeKey(),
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

/** Only cake lines ask for tiers, flavor and weight. */
function isCake(category: string): boolean {
  return category.trim() === "کیک";
}

/** Thousands separators for a money input, e.g. 1500000 becomes 1,500,000. */
function moneyText(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** Buyer details of a shop or company, keyed like the invoice detail fields. */
function customerDetailValues(customer: Customer): Record<string, string> {
  return {
    buyerNationalId: customer.nationalId ?? "",
    buyerEconomicCode: customer.economicCode ?? "",
    buyerRegistrationNumber: customer.registrationNumber ?? "",
    buyerPostalCode: customer.postalCode ?? "",
    buyerAddress: customer.address ?? "",
    buyerPhone: customer.phone ?? "",
    buyerCompanyName: customer.kind === "company" ? customer.name : "",
  };
}

/** Fills the invoice buyer fields this kind has, from the picked customer file. */
function mergeCustomerDetails(
  type: InvoiceTypeId,
  current: Record<string, string>,
  customer: Customer | null,
): Record<string, string> {
  if (!customer) return current;
  const allowed = new Set(invoiceTypeDef(type).fields.map((field) => field.id));
  const next = { ...current };
  for (const [id, value] of Object.entries(customerDetailValues(customer))) {
    const clean = value.trim();
    if (allowed.has(id) && clean) next[id] = clean;
  }
  return next;
}

export function InvoiceForm({
  customers: initialCustomers,
  products,
  cards = [],
  categories,
  today,
}: InvoiceFormProps) {
  const router = useRouter();

  const customers = initialCustomers;
  const [customerId, setCustomerId] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(today);
  const [deliveryTime, setDeliveryTime] = useState("");
  const [sameRecipient, setSameRecipient] = useState(true);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [note, setNote] = useState("");
  const [discount, setDiscount] = useState("");
  const [withTax, setWithTax] = useState(false);
  const [paid, setPaid] = useState("");
  const [carryPrevious, setCarryPrevious] = useState(true);
  const [method, setMethod] = useState("cash");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [chequeOwner, setChequeOwner] = useState("");
  const [chequeNationalId, setChequeNationalId] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [transferCard, setTransferCard] = useState("");
  const [transferTracking, setTransferTracking] = useState("");
  const [sourceCardId, setSourceCardId] = useState("");
  const [items, setItems] = useState<DraftItem[]>([emptyItem()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Kind of invoice: picked first from a popup; it decides the fields and tax.
  const [invoiceType, setInvoiceType] = useState<InvoiceTypeId | null>(null);
  const [typeOpen, setTypeOpen] = useState(false);
  const [details, setDetails] = useState<Record<string, string>>({});

  const typeDef = invoiceType ? invoiceTypeDef(invoiceType) : null;

  const pickType = (next: InvoiceTypeId) => {
    setInvoiceType(next);
    setWithTax(invoiceTaxEnabled(next, withTax));
    setDetails((current) =>
      mergeCustomerDetails(
        next,
        normalizeInvoiceDetails(next, current),
        customers.find((entry) => entry.id === customerId) ?? null,
      ),
    );
    setTypeOpen(false);
  };

  const pickCustomer = (nextId: string) => {
    setCustomerId(nextId);
    const customer = customers.find((entry) => entry.id === nextId) ?? null;
    if (invoiceType && customer) {
      setDetails((current) => mergeCustomerDetails(invoiceType, current, customer));
    }
  };

  const selected = useMemo(
    () => customers.find((entry) => entry.id === customerId) ?? null,
    [customers, customerId],
  );

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  /** Units the picked product sells by; more than one becomes a list to choose from. */
  const unitsFor = (productId: string): string[] => {
    const product = products.find((entry) => entry.id === productId);
    return product ? splitUnits(product.unit) : [];
  };

  const priceFor = (product: SellableProduct, unit: string): number => {
    const prices = product.unitPrices ?? {};
    if (prices[unit] && prices[unit] > 0) return prices[unit];
    return product.salePrice;
  };

  const changeCategory = (key: string, category: string) => {
    updateItem(key, { category, productId: "", title: "", unit: "عدد", unitPrice: "" });
  };

  const pickProduct = (key: string, productId: string) => {
    if (productId === CUSTOM_PRODUCT) {
      updateItem(key, { productId: CUSTOM_PRODUCT, title: "", unit: "عدد", unitPrice: "" });
      return;
    }
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      updateItem(key, { productId: "", title: "", unitPrice: "" });
      return;
    }
    const initialUnit = splitUnits(product.unit)[0] ?? "عدد";
    const initialPrice = priceFor(product, initialUnit);
    updateItem(key, {
      productId,
      title: product.title,
      unit: initialUnit,
      unitPrice: initialPrice > 0 ? String(initialPrice) : "",
    });
  };

  const subtotal = items.reduce(
    (sum, row) => sum + Math.max(0, Math.round(num(row.quantity) * num(row.unitPrice))),
    0,
  );
  const taxable = Math.max(0, subtotal - num(discount));
  /** Tax is 10 percent of the amount after discount; the kind decides if it applies. */
  const taxOn = invoiceType ? invoiceTaxEnabled(invoiceType, withTax) : false;
  const taxAmount = taxOn ? Math.round(taxable * 0.1) : 0;
  const total = taxable + taxAmount;
  const previousDebt = selected && selected.balance > 0 ? selected.balance : 0;
  const carried = carryPrevious && previousDebt > 0;
  /** What this invoice can take: its own total plus the old balance, if added. */
  const payable = total + (carried ? previousDebt : 0);
  const remaining = Math.max(0, payable - num(paid));

  const submit = async (status: "registered" | "draft") => {
    setError(null);
    setNotice(null);

    if (!selected) {
      setError("مشتری را از فهرست مشتریان ثبت‌شده انتخاب کنید.");
      return;
    }

    if (!invoiceType) {
      setError("اول نوع فاکتور را انتخاب کنید.");
      return;
    }

    const payload = {
      type: invoiceType,
      details,
      customerId: selected.id,
      customerName: selected.name,
      customerPhone: selected.phone,
      deliveryDate,
      deliveryTime,
      recipientName: sameRecipient ? selected.name : recipientName,
      recipientPhone: sameRecipient ? selected.phone : recipientPhone,
      note,
      discount,
      withTax: taxOn,
      paid,
      carryPrevious,
      method,
      sourceCardId,
      chequeNumber,
      chequeBank,
      chequeOwner,
      chequeNationalId,
      chequeDate,
      transferCard,
      transferTracking,
      status,
      items: items.map((row) => ({
        productId:
          row.productId && row.productId !== CUSTOM_PRODUCT ? row.productId : null,
        category: row.category,
        title: row.title,
        unit: row.unit,
        quantity: row.quantity,
        layers: isCake(row.category) ? row.layers : 0,
        flavor: isCake(row.category) ? row.flavor : "",
        weightGrams: isCake(row.category) ? row.weightGrams : "",
        unitPrice: row.unitPrice,
        discount: "0",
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

  const renderDetailField = (field: InvoiceFieldDef) => {
    const id = `invoice-detail-${field.id}`;
    const value = details[field.id] ?? "";
    const setValue = (next: string) =>
      setDetails((current) => ({ ...current, [field.id]: next }));
    return (
      <div
        key={field.id}
        className={`field ${field.kind === "textarea" ? "sm:col-span-2" : ""}`}
      >
        <label htmlFor={id} className="label">
          {field.label}
        </label>
        {field.kind === "textarea" ? (
          <textarea
            id={id}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="textarea text-[0.82rem]"
            rows={2}
            maxLength={field.maxLength ?? 400}
            placeholder={field.placeholder}
          />
        ) : (
          <input
            id={id}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="input py-2 text-[0.82rem]"
            maxLength={field.maxLength ?? 400}
            placeholder={field.placeholder}
          />
        )}
      </div>
    );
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
      {notice && (
        <p className="rounded-2xl border border-goose/30 bg-mint/40 px-4 py-3 text-[0.82rem] leading-6 text-plum-deep">
          {notice}
        </p>
      )}

      {invoiceType === null || !typeDef ? (
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-8 text-center">
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">INVOICE TYPE</p>
          <h2 className="mt-3 text-lg text-plum-deep">اول نوع فاکتور را انتخاب کنید</h2>
          <p className="mx-auto mt-2 max-w-xl text-[0.8rem] leading-6 text-ink-soft">
            فیلدها و مالیات هر فاکتور به نوع آن بستگی دارد. مثلاً فاکتور رسمی مالیات و مشخصات کامل
            خریدار و فروشنده دارد و فاکتور غیر رسمی مالیات ندارد.
          </p>
          <button
            type="button"
            onClick={() => setTypeOpen(true)}
            className="btn btn-primary mt-5"
          >
            انتخاب نوع فاکتور
          </button>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-plum/10 bg-lilac-soft/40 p-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[0.68rem] text-ink-soft">نوع فاکتور</p>
            <p className="mt-0.5 text-sm font-semibold text-plum-deep">{typeDef.label}</p>
            <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">{typeDef.description}</p>
          </div>
          <button
            type="button"
            onClick={() => setTypeOpen(true)}
            className="btn btn-ghost btn-sm shrink-0"
          >
            تغییر نوع فاکتور
          </button>
        </section>
      )}

      {invoiceType !== null && typeDef && (
      <>
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-plum-deep">اطلاعات مشتری (خریدار)</h2>
          <a
            href="/admin/accounting/customers"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
          >
            + ثبت مشتری تازه
          </a>
        </div>

        <div className="mt-5 grid gap-4">
          <div className="field">
            <label htmlFor="invoice-customer" className="label">
              مشتری ثبت‌شده
            </label>
            <select
              id="invoice-customer"
              value={customerId}
              onChange={(event) => pickCustomer(event.target.value)}
              className="select"
              required
            >
              <option value="">— انتخاب مشتری —</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id} disabled={customer.isDeleted}>
                  {customer.code ? `${customer.code} — ` : ""}
                  {customer.name}
                  {customer.isDeleted ? " (حذف‌شده)" : ""}
                  {customer.phone ? ` — ${customer.phone}` : ""}
                </option>
              ))}
            </select>
            <p className="text-[0.68rem] leading-5 text-ink-soft/70">
              اطلاعات مشتری از صفحهٔ مشتریان خوانده می‌شود. برای ثبت مشتری تازه، صفحهٔ مشتریان در
              تب تازه باز می‌شود؛ بعد از ثبت، همین‌جا او را انتخاب کنید.
            </p>
          </div>
          <p className="text-[0.68rem] leading-5 text-ink-soft/70">
            تاریخ ثبت فاکتور سیستمی است و روز ثبت ({formatFaDate(today)}) روی فاکتور می‌خورد.
          </p>
        </div>

        {selected && (
          <>
            <div className="mt-4 grid gap-2 rounded-2xl bg-cream/60 px-4 py-3 text-[0.78rem] sm:grid-cols-2">
              <p>
                <span className="text-ink-soft">کد مشتری: </span>
                <span className="font-medium text-plum-deep" dir="ltr">
                  {selected.code || "—"}
                </span>
              </p>
              <p>
                <span className="text-ink-soft">نوع: </span>
                <span className="font-medium text-ink">
                  {CUSTOMER_KIND_LABELS[selected.kind] ?? selected.kind}
                </span>
              </p>
              <p>
                <span className="text-ink-soft">نام: </span>
                <span className="font-medium text-ink">{selected.name}</span>
              </p>
              <p>
                <span className="text-ink-soft">تماس: </span>
                <span className="text-ink" dir="ltr">
                  {selected.phone || "—"}
                  {selected.phone2 ? ` — ${selected.phone2}` : ""}
                </span>
              </p>
              <p className="sm:col-span-2">
                <span className="text-ink-soft">نشانی: </span>
                <span className="text-ink">
                  {[selected.address, selected.address2].filter(Boolean).join(" — ") || "—"}
                </span>
              </p>
              {selected.nationalId && (
                <p>
                  <span className="text-ink-soft">شناسه/کد ملی: </span>
                  <span className="text-ink" dir="ltr">
                    {selected.nationalId}
                  </span>
                </p>
              )}
              {selected.economicCode && (
                <p>
                  <span className="text-ink-soft">کد اقتصادی: </span>
                  <span className="text-ink" dir="ltr">
                    {selected.economicCode}
                  </span>
                </p>
              )}
              {selected.registrationNumber && (
                <p>
                  <span className="text-ink-soft">شماره ثبت: </span>
                  <span className="text-ink" dir="ltr">
                    {selected.registrationNumber}
                  </span>
                </p>
              )}
              {selected.postalCode && (
                <p>
                  <span className="text-ink-soft">کد پستی: </span>
                  <span className="text-ink" dir="ltr">
                    {selected.postalCode}
                  </span>
                </p>
              )}
              {selected.note && (
                <p className="sm:col-span-2">
                  <span className="text-ink-soft">یادداشت: </span>
                  <span className="text-ink">{selected.note}</span>
                </p>
              )}
              <div className="sm:col-span-2">
                <p>
                  <span className="text-ink-soft">
                    {selected.balance >= 0 ? "بدهی باقی‌مانده: " : "بستانکاری باقی‌مانده: "}
                  </span>
                  <span
                    className={`font-semibold ${selected.balance > 0 ? "text-amber-700" : selected.balance < 0 ? "text-goose" : "text-ink"}`}
                  >
                    {selected.balance === 0
                      ? "تسویه"
                      : `${faNumber(Math.abs(selected.balance))} تومان`}
                  </span>
                </p>
                {selected.balance > 0 && (
                  <label className="mt-2 flex items-start gap-2 text-[0.72rem] leading-5 text-ink-soft">
                    <input
                      type="checkbox"
                      checked={carryPrevious}
                      onChange={(event) => setCarryPrevious(event.target.checked)}
                      className="mt-0.5 size-4 rounded border-plum/30"
                    />
                    این بدهی به فاکتور تازه اضافه شود. اگر تیک را بردارید، بدهی جدا می‌ماند و
                    بعداً از گزارش‌ها تسویه می‌شود.
                  </label>
                )}
                {selected.balance < 0 && (
                  <p className="mt-2 text-[0.68rem] leading-5 text-ink-soft/80">
                    بستانکاری در حساب مشتری می‌ماند و از گزارش‌ها پرداخت می‌شود.
                  </p>
                )}
              </div>
            </div>

            {typeDef.fields.some((field) => field.group === "buyer") && (
              <div className="mt-4 rounded-2xl border border-plum/10 bg-lilac-soft/25 p-4">
                <p className="text-[0.72rem] font-semibold text-plum/80">مشخصات خریدار</p>
                <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
                  این اطلاعات از پروندهٔ مشتری خوانده می‌شود.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {typeDef.fields.filter((field) => field.group === "buyer").map(renderDetailField)}
                </div>
              </div>
            )}
          </>
        )}

      </section>

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-plum-deep">اقلام فاکتور</h2>
          <button
            type="button"
            onClick={() => setItems((rows) => [...rows, emptyItem()])}
            className="btn btn-ghost btn-sm"
          >
            + افزودن محصول
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {items.map((row, index) => {
            const categoryProducts = products.filter(
              (product) => product.category === row.category,
            );
            const custom = row.productId === CUSTOM_PRODUCT;
            const showNameInput =
              row.category === "" || categoryProducts.length === 0 || custom;
            const lineTotal = Math.max(
              0,
              Math.round(num(row.quantity) * num(row.unitPrice)),
            );
            return (
              <div key={row.key} className="rounded-2xl border border-plum/10 bg-lilac-soft/25 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.72rem] font-semibold text-plum/80">
                    قلم {faNumber(index + 1)}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[0.7rem] text-ink-soft">
                      جمع: <span className="font-medium text-plum-deep">{faNumber(lineTotal)}</span>
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setItems((rows) => rows.filter((entry) => entry.key !== row.key))}
                        className="rounded-lg px-2 py-1 text-[0.7rem] text-red-700/70 hover:bg-red-50"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="field">
                    <label className="label">دسته‌بندی</label>
                    <select
                      value={row.category}
                      onChange={(event) => changeCategory(row.key, event.target.value)}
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
                        value={row.productId}
                        onChange={(event) => pickProduct(row.key, event.target.value)}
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
                        value={row.title}
                        onChange={(event) => updateItem(row.key, { title: event.target.value })}
                        className="input"
                        placeholder="نام محصول تازه"
                        required
                      />
                    )}
                    {custom && categoryProducts.length > 0 && (
                      <input
                        value={row.title}
                        onChange={(event) => updateItem(row.key, { title: event.target.value })}
                        className="input mt-2"
                        placeholder="نام محصول تازه"
                        required
                      />
                    )}
                  </div>

                  <div className="field">
                    <label className="label">واحد</label>
                    {unitsFor(row.productId).length > 1 ? (
                      <select
                        value={row.unit}
                        onChange={(event) => {
                          const nextUnit = event.target.value;
                          const product = products.find((entry) => entry.id === row.productId);
                          const nextPrice = product ? priceFor(product, nextUnit) : 0;
                          updateItem(row.key, {
                            unit: nextUnit,
                            unitPrice: nextPrice > 0 ? String(nextPrice) : row.unitPrice,
                          });
                        }}
                        className="select"
                      >
                        {unitsFor(row.productId).map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={row.unit}
                        onChange={(event) => updateItem(row.key, { unit: event.target.value })}
                        className="input"
                        placeholder="عدد"
                      />
                    )}
                  </div>

                  <div className="field">
                    <label className="label">تعداد</label>
                    <input
                      value={row.quantity}
                      onChange={(event) => updateItem(row.key, { quantity: event.target.value })}
                      className="input"
                      dir="ltr"
                      inputMode="numeric"
                      required
                    />
                  </div>

                  <div className="field">
                    <label className="label">قیمت واحد (تومان)</label>
                    <input
                      value={moneyText(row.unitPrice)}
                      onChange={(event) =>
                        updateItem(row.key, { unitPrice: digitsOnly(event.target.value) })
                      }
                      className="input"
                      dir="ltr"
                      inputMode="numeric"
                      placeholder="0"
                      required
                    />
                  </div>

                  {isCake(row.category) && (
                    <>
                      <div className="field">
                        <label className="label">تعداد طبقات</label>
                        <input
                          value={row.layers}
                          onChange={(event) => updateItem(row.key, { layers: event.target.value })}
                          className="input"
                          dir="ltr"
                          inputMode="numeric"
                          required
                        />
                      </div>

                      <div className="field">
                        <label className="label">طعم</label>
                        <input
                          value={row.flavor}
                          onChange={(event) => updateItem(row.key, { flavor: event.target.value })}
                          className="input"
                          placeholder="شکلات و فندق"
                          required
                        />
                      </div>

                      <div className="field">
                        <label className="label">وزن (گرم)</label>
                        <input
                          value={row.weightGrams}
                          onChange={(event) =>
                            updateItem(row.key, { weightGrams: event.target.value })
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
                  {row.category === ""
                    ? "محصول خارج از منو را با نام و قیمت خودش ثبت کنید."
                    : categoryProducts.length === 0
                      ? "در این دسته محصولی ثبت نشده است؛ نام محصول تازه را بنویسید."
                      : "محصول را از همین دسته انتخاب کنید."}
                </p>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[0.68rem] leading-5 text-ink-soft/70">
          با انتخاب محصول، قیمت فروش ثبت‌شدهٔ آن خودکار پر می‌شود. قیمت هر قلم در همین فاکتور
          ذخیره می‌شود و تغییر بعدی قیمت محصول، فاکتورهای قبلی را عوض نمی‌کند.
        </p>
      </section>

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <h2 className="text-sm font-semibold text-plum-deep">تاریخ و ساعت تحویل</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="invoice-delivery-date" className="label">
              تاریخ تحویل
            </label>
            <JalaliDatePicker
              id="invoice-delivery-date"
              value={deliveryDate}
              onChange={setDeliveryDate}
            />
          </div>

          <div className="field">
            <label htmlFor="invoice-delivery-time" className="label">
              ساعت تحویل
            </label>
            <select
              id="invoice-delivery-time"
              value={deliveryTime}
              onChange={(event) => setDeliveryTime(event.target.value)}
              className="select"
              dir="ltr"
            >
              <option value="">— انتخاب ساعت —</option>
              {DELIVERY_TIMES.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-plum/10 bg-lilac-soft/25 p-3.5">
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
              <label htmlFor="invoice-recipient" className="label">
                نام تحویل‌گیرنده
              </label>
              <input
                id="invoice-recipient"
                value={sameRecipient ? (selected?.name ?? "") : recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                readOnly={sameRecipient}
                className="input"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="invoice-recipient-phone" className="label">
                موبایل تحویل‌گیرنده
              </label>
              <input
                id="invoice-recipient-phone"
                value={sameRecipient ? (selected?.phone ?? "") : recipientPhone}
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
            اگر شخص دیگری فاکتور را تحویل می‌گیرد، تیک را بردارید و اطلاعات او را بنویسید.
          </p>
        </div>
      </section>

      {typeDef.fields.some((field) => field.group !== "buyer") && (
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">
            اطلاعات «{typeDef.label}»
          </h2>
          <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
            این فیلدها مخصوص همین نوع فاکتور هستند و روی برگهٔ چاپی هم می‌آیند. خالی گذاشتن آن‌ها
            اشکالی ندارد.
          </p>
          {(["seller", "extra"] as const).map((group) => {
            const rows = typeDef.fields.filter((field) => field.group === group);
            if (rows.length === 0) return null;
            return (
              <div key={group} className="mt-4">
                <p className="text-[0.72rem] font-semibold text-plum/80">
                  {INVOICE_FIELD_GROUP_LABELS[group]}
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {rows.map(renderDetailField)}
                </div>
              </div>
            );
          })}
        </section>
      )}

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
            {typeDef.taxMode === "none" ? (
              <p className="rounded-2xl border border-plum/10 bg-cream/50 px-3.5 py-3 text-[0.76rem] leading-5 text-ink-soft">
                «{typeDef.label}» مالیات ندارد و بدون مالیات ثبت می‌شود.
              </p>
            ) : typeDef.taxMode === "required" ? (
              <p className="rounded-2xl border border-plum/10 bg-cream/50 px-3.5 py-3 text-[0.76rem] leading-5 text-ink-soft">
                «{typeDef.label}» با مالیات ۱۰٪ روی مبلغ بعد از تخفیف ثبت می‌شود.
              </p>
            ) : (
              <label className="flex items-start gap-2 rounded-2xl border border-plum/10 bg-cream/50 px-3.5 py-3 text-[0.76rem] leading-5 text-ink-soft">
                <input
                  type="checkbox"
                  checked={withTax}
                  onChange={(event) => setWithTax(event.target.checked)}
                  className="mt-0.5 size-4 rounded border-plum/30"
                />
                <span>
                  مالیات ۱۰٪ روی مبلغ بعد از تخفیف حساب شود و به فاکتور اضافه شود. اگر تیک را
                  بردارید، فاکتور بدون مالیات ثبت می‌شود.
                </span>
              </label>
            )}
            <div className="field">
              <label htmlFor="invoice-note" className="label">
                توضیحات فاکتور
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
          <h2 className="text-sm font-semibold text-plum-deep">پرداخت بیعانه</h2>
          <div className="mt-4 space-y-4">
            <div className="field">
              <label htmlFor="invoice-paid" className="label">
                مبلغ بیعانه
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
                روش پرداخت بیعانه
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

            {method === "cheque" && (
              <div className="space-y-3 rounded-2xl border border-plum/15 bg-white/70 p-4">
                <div className="field">
                  <label htmlFor="invoice-cheque-number" className="label">
                    شماره چک
                  </label>
                  <input
                    id="invoice-cheque-number"
                    value={chequeNumber}
                    onChange={(event) => setChequeNumber(event.target.value.replace(/\D/g, "").slice(0, 16))}
                    className="input"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={16}
                    minLength={16}
                    pattern="[0-9]{16}"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="invoice-cheque-bank" className="label">
                    بانک صادرکننده
                  </label>
                  <input
                    id="invoice-cheque-bank"
                    value={chequeBank}
                    onChange={(event) => setChequeBank(event.target.value)}
                    className="input"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="invoice-cheque-owner" className="label">
                    نام و نام خانوادگی صاحب چک
                  </label>
                  <input
                    id="invoice-cheque-owner"
                    value={chequeOwner}
                    onChange={(event) => setChequeOwner(event.target.value)}
                    className="input"
                    required
                  />
                </div>
                <div className="field">
                  <span className="label">تاریخ چک</span>
                  <JalaliDatePicker id="invoice-cheque-date" value={chequeDate} onChange={setChequeDate} />
                </div>
                <div className="field">
                  <label htmlFor="invoice-cheque-nid" className="label">
                    کد ملی صاحب چک
                  </label>
                  <input
                    id="invoice-cheque-nid"
                    value={chequeNationalId}
                    onChange={(event) => setChequeNationalId(event.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="input"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    minLength={10}
                    pattern="[0-9]{10}"
                    required
                  />
                </div>
              </div>
            )}

            {method === "transfer" && (
              <div className="space-y-3 rounded-2xl border border-plum/15 bg-white/70 p-4">
                <div className="field">
                  <label htmlFor="invoice-transfer-card" className="label">
                    شماره کارت مبدا
                  </label>
                  <input
                    id="invoice-transfer-card"
                    value={transferCard}
                    onChange={(event) => setTransferCard(event.target.value.replace(/\D/g, ""))}
                    className="input"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={16}
                  />
                </div>
                <div className="field">
                  <label htmlFor="invoice-transfer-tracking" className="label">
                    شماره پیگیری
                  </label>
                  <input
                    id="invoice-transfer-tracking"
                    value={transferTracking}
                    onChange={(event) => setTransferTracking(event.target.value)}
                    className="input"
                    dir="ltr"
                  />
                </div>
              </div>
            )}


          <div className="field">
            <label htmlFor="invoice-card" className="label">
              کارت مقصد دریافت
            </label>
            <select
              id="invoice-card"
              value={sourceCardId}
              onChange={(event) => setSourceCardId(event.target.value)}
              className="select"
            >
              <option value="">— انتخاب نشده —</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name}
                  {card.cardMasked ? ` (${card.cardMasked})` : ""} — موجودی: {formatMoney(card.balance)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
              اگر کارت را انتخاب کنید، این دریافت به‌صورت واریز در گردش همان کارت ثبت می‌شود.
            </p>
          </div>

            <dl className="space-y-2 rounded-2xl bg-white/70 p-4 text-[0.82rem]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">جمع فاکتور</dt>
                <dd className="font-medium text-ink">{faNumber(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">تخفیف</dt>
                <dd className="font-medium text-ink">{faNumber(num(discount))}</dd>
              </div>
              {taxOn && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">مالیات (۱۰٪)</dt>
                  <dd className="font-medium text-ink">{faNumber(taxAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-plum/10 pt-2">
                <dt className="font-semibold text-plum-deep">مبلغ نهایی</dt>
                <dd className="font-semibold text-plum-deep">{faNumber(total)} تومان</dd>
              </div>
              {carried && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">بدهی باقی‌مانده</dt>
                  <dd className="font-medium text-amber-700">{faNumber(previousDebt)} تومان</dd>
                </div>
              )}
              {carried && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">مبلغ قابل پرداخت این فاکتور</dt>
                  <dd className="font-medium text-plum-deep">{faNumber(payable)} تومان</dd>
                </div>
              )}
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
                onClick={() => submit("registered")}
                disabled={saving}
                className="btn btn-primary btn-sm flex-1"
              >
                {saving ? "در حال ثبت…" : "ثبت فاکتور"}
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
              پس از ثبت، اقلام فاکتور تغییر نمی‌کنند. بعد از ثبت می‌توانید در صفحهٔ فاکتور آن را
              «صادر» و سپس «تحویل‌شده» کنید. برای اصلاح، فاکتور را لغو کنید و فاکتور تازه بزنید.
            </p>
          </div>
        </div>
      </section>
      </>
      )}

      {typeOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="انتخاب نوع فاکتور"
        >
          <button
            type="button"
            aria-label="بستن"
            onClick={() => setTypeOpen(false)}
            className="absolute inset-0 bg-plum-deep/40 backdrop-blur-sm"
          />
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-plum/10 bg-[#fbf8f5] p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base text-plum-deep">نوع فاکتور را انتخاب کنید</h2>
              <button
                type="button"
                onClick={() => setTypeOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-xl border border-plum/15 bg-white text-plum-deep"
                aria-label="بستن پاپ‌آپ"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-[0.72rem] leading-5 text-ink-soft">
              بعد از انتخاب، فیلدهای همان نوع فاکتور نمایش داده می‌شود.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {INVOICE_TYPES.map((type) => {
                const active = type.id === invoiceType;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => pickType(type.id)}
                    className={`rounded-2xl border px-4 py-3 text-start transition ${
                      active
                        ? "border-plum bg-plum text-white"
                        : "border-plum/10 bg-white text-ink hover:border-plum/40"
                    }`}
                  >
                    <span className="block text-[0.84rem] font-semibold">{type.label}</span>
                    <span
                      className={`mt-1 block text-[0.7rem] leading-5 ${
                        active ? "text-white/80" : "text-ink-soft"
                      }`}
                    >
                      {type.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
