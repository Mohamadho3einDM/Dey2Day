"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { Expense, SourceCard } from "@/lib/accounting/types";
import { EXPENSE_EXPORT_COLUMNS } from "@/lib/accounting/export-columns";
import { ExportMenu } from "@/components/admin/accounting/export-menu";
import {
  ClearColumnFilters,
  ColumnSearchInput,
  ColumnSelectFilter,
  DateRangeFilter,
  distinctValues,
  inDateRange,
  matchesColumnQueries,
} from "@/components/admin/accounting/column-search";
import {
  EXPENSE_SOURCE_LABELS,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  formatQuantity,
} from "@/lib/accounting/utils";

interface WarehouseOption {
  id: string;
  name: string;
  unit: string;
  stock: number;
}

interface ExpensesManagerProps {
  expenses: Expense[];
  categories: string[];
  cards?: SourceCard[];
  today: string;
  warehouseItems?: WarehouseOption[];
}

/** Thousands separators for the amount box. */
function moneyText(value: string): string {
  return value ? Number(value).toLocaleString("en-US") : "";
}

export function ExpensesManager({
  expenses,
  categories,
  cards = [],
  today,
  warehouseItems = [],
}: ExpensesManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [warehouseItemId, setWarehouseItemId] = useState("");
  const [warehouseQty, setWarehouseQty] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "سایر");
  const [amount, setAmount] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [weightNote, setWeightNote] = useState("");
  const [brand, setBrand] = useState("");
  const [shopName, setShopName] = useState("");
  const [sourceCardId, setSourceCardId] = useState("");
  const [spentAt, setSpentAt] = useState(today);
  const [method, setMethod] = useState("cash");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [chequeOwner, setChequeOwner] = useState("");
  const [chequeNationalId, setChequeNationalId] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [transferCardTo, setTransferCardTo] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // One search box under each table header; a row must match every filled box.
  // Date, category, source card and creator are drop-downs / a Jalali range instead.
  const [qTitle, setQTitle] = useState("");
  const [qBrand, setQBrand] = useState("");
  const [qShop, setQShop] = useState("");
  const [qCategory, setQCategory] = useState("");
  const [qQuantity, setQQuantity] = useState("");
  const [qWeight, setQWeight] = useState("");
  const [qAmount, setQAmount] = useState("");
  const [qCard, setQCard] = useState("");
  const [qCreator, setQCreator] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const clearFilters = () => {
    setQTitle("");
    setQBrand("");
    setQShop("");
    setQCategory("");
    setQQuantity("");
    setQWeight("");
    setQAmount("");
    setQCard("");
    setQCreator("");
    setDateFrom("");
    setDateTo("");
  };
  const hasColumnFilters = [
    qTitle, qBrand, qShop, qCategory, qQuantity, qWeight, qAmount, qCard, qCreator, dateFrom, dateTo,
  ].some(Boolean);
  function expenseCardLabel(expense: Expense): string {
    return expense.sourceCardName || EXPENSE_SOURCE_LABELS[expense.sourceAccount] || "";
  }
  const categoryFilterOptions = useMemo(
    () =>
      distinctValues([...categories, ...expenses.map((row) => row.category)]).map((name) => ({
        value: name,
        label: name,
      })),
    [categories, expenses],
  );
  const cardFilterOptions = useMemo(() => {
    const options = distinctValues(expenses.map((row) => expenseCardLabel(row))).map((name) => ({
      value: name,
      label: name,
    }));
    if (expenses.some((row) => !expenseCardLabel(row))) {
      options.push({ value: "__none", label: "بدون کارت مبدا" });
    }
    return options;
  }, [expenses]);
  const creatorFilterOptions = useMemo(() => {
    const options = distinctValues(expenses.map((row) => row.createdByName)).map((name) => ({
      value: name,
      label: name,
    }));
    if (expenses.some((row) => !row.createdByName)) {
      options.push({ value: "__none", label: "بدون ثبت‌کننده" });
    }
    return options;
  }, [expenses]);
  const visibleExpenses = useMemo(
    () =>
      expenses.filter(
        (expense) =>
          matchesColumnQueries(
            [
              formatFaDate(expense.spentAt),
              expense.title + " " + expense.note + " " + (expense.method !== "cash" ? (PAYMENT_METHOD_LABELS[expense.method] ?? expense.method) : "") + " " + expense.chequeNumber + " " + expense.attachmentName,
              expense.brand, expense.shopName, expense.category,
              String(faNumber(expense.quantity)), expense.weightNote,
              formatMoney(expense.amount),
              expenseCardLabel(expense),
              expense.createdByName, expense.attachmentName ? "دیدن فایل " + expense.attachmentName : "",
            ],
            ["", qTitle, qBrand, qShop, "", qQuantity, qWeight, qAmount, "", "", ""],
          ) &&
          inDateRange(expense.spentAt, dateFrom, dateTo) &&
          (!qCategory || expense.category === qCategory) &&
          (!qCard || (qCard === "__none" ? !expenseCardLabel(expense) : expenseCardLabel(expense) === qCard)) &&
          (!qCreator || (qCreator === "__none" ? !expense.createdByName : expense.createdByName === qCreator)),
      ),
    [expenses, qTitle, qBrand, qShop, qCategory, qQuantity, qWeight, qAmount, qCard, qCreator, dateFrom, dateTo],
  );

  const resetForm = () => {
    setTitle("");
    setWarehouseItemId("");
    setWarehouseQty("");
    setAmount("");
    setQuantity("1");
    setWeightNote("");
    setBrand("");
    setShopName("");
    setNote("");
    setChequeNumber("");
    setChequeBank("");
    setChequeOwner("");
    setChequeNationalId("");
    setChequeDate("");
    setTransferCardTo("");
    setAttachmentUrl("");
    setAttachmentName("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const uploadFile = async (file: File) => {
    setError(null);
    setNotice(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/accounting/expenses/attachment", {
        method: "POST",
        body: form,
      });
      const data = (await response.json().catch(() => null)) as
        | { url?: string; name?: string; error?: string }
        | null;

      if (!response.ok || !data?.url) {
        setError(data?.error ?? "آپلود فایل ناموفق بود.");
        return;
      }

      setAttachmentUrl(data.url);
      setAttachmentName(data.name ?? file.name);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/accounting/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          amount,
          quantity,
          weightNote,
          brand,
          shopName,
          sourceCardId,
          spentAt,
          method,
          chequeNumber,
          chequeBank,
          chequeOwner,
          chequeNationalId,
          chequeDate,
          transferCardTo,
          attachmentUrl,
          attachmentName,
          note,
          warehouseItemId,
          warehouseQty,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت هزینه ناموفق بود.");
        return;
      }

      setNotice("هزینه ثبت شد.");
      resetForm();
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ newCategory }),
      });
      if (!response.ok) {
        setError("افزودن دسته ناموفق بود.");
        return;
      }
      setCategory(newCategory.trim());
      setNewCategory("");
      setNotice("دستهٔ هزینه اضافه شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (expense: Expense) => {
    if (!window.confirm(`هزینهٔ «${expense.title}» حذف شود؟`)) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/expenses?id=${expense.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("حذف هزینه ناموفق بود.");
        return;
      }
      setNotice("هزینه حذف شد.");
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
        <h2 className="text-sm font-semibold text-plum-deep">ثبت هزینه</h2>

        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="e-title" className="label">
              عنوان هزینه
            </label>
            <input
              id="e-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="input"
              placeholder="مثلاً خرید آرد و شکر"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="e-brand" className="label">
              برند (اختیاری)
            </label>
            <input
              id="e-brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              className="input"
              placeholder="مثلاً پریزاد"
            />
          </div>

          <div className="field">
            <label htmlFor="e-shop-name" className="label">
              نام فروشگاه (اختیاری)
            </label>
            <input
              id="e-shop-name"
              value={shopName}
              onChange={(event) => setShopName(event.target.value)}
              className="input"
              placeholder="نام فروشگاهی که خریده‌اید"
            />
          </div>

          <div className="field">
            <label htmlFor="e-category" className="label">
              دسته
            </label>
            <select
              id="e-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="select"
            >
              {categories.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <div className="mt-2 flex gap-2">
              <input
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                className="input py-1.5 text-[0.78rem]"
                placeholder="دستهٔ تازه"
                aria-label="دستهٔ هزینهٔ تازه"
              />
              <button
                type="button"
                onClick={addCategory}
                disabled={busy}
                className="shrink-0 rounded-xl border border-plum/15 px-3 text-[0.72rem] text-plum transition hover:bg-lilac-soft"
              >
                افزودن
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="e-amount" className="label">
              مبلغ (تومان)
            </label>
            <input
              id="e-amount"
              value={moneyText(amount)}
              onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="e-quantity" className="label">
              تعداد
            </label>
            <input
              id="e-quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
            />
          </div>

          <div className="field">
            <label htmlFor="e-weight-note" className="label">
              وزن (اختیاری)
            </label>
            <input
              id="e-weight-note"
              value={weightNote}
              onChange={(event) => setWeightNote(event.target.value)}
              className="input"
              placeholder="مثلاً ۵ کیلو"
            />
          </div>

          <div className="field">
            <label htmlFor="e-warehouse-item" className="label">
              افزودن به انبار (اختیاری)
            </label>
            <select
              id="e-warehouse-item"
              value={warehouseItemId}
              onChange={(event) => setWarehouseItemId(event.target.value)}
              className="select"
            >
              <option value="">— بدون ورود به انبار —</option>
              {warehouseItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.unit}) — موجودی: {faNumber(item.stock)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
              اگر این خرید کالای انبار است، کالا را انتخاب کنید تا مقدارش به موجودی اضافه شود.
            </p>
          </div>

          {warehouseItemId && (
            <div className="field">
              <label htmlFor="e-warehouse-qty" className="label">
                مقدار واردشده به انبار
              </label>
              <input
                id="e-warehouse-qty"
                value={warehouseQty}
                onChange={(event) => setWarehouseQty(event.target.value)}
                className="input"
                dir="ltr"
                inputMode="decimal"
                placeholder="مثلاً ۱۰۰"
              />
              <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
                واحد: {warehouseItems.find((item) => item.id === warehouseItemId)?.unit ?? "عدد"}
              </p>
            </div>
          )}

          <div className="field">
            <label htmlFor="e-source" className="label">
              کارت مبدا
            </label>
            <select
              id="e-source"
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
              کارت‌ها از بخش «کارت‌های مبدأ» تعریف می‌شوند؛ با انتخاب کارت، مبلغ از گردش همان کارت کم می‌شود.
            </p>
          </div>

          <div className="field">
            <label htmlFor="e-date" className="label">
              تاریخ
            </label>
            <JalaliDatePicker id="e-date" value={spentAt} onChange={setSpentAt} />
          </div>

          <div className="field">
            <label htmlFor="e-method" className="label">
              روش پرداخت
            </label>
            <select
              id="e-method"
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
            <div className="space-y-3 rounded-2xl border border-plum/15 bg-cream/40 p-4 sm:col-span-2">
              <div className="field">
                <label htmlFor="e-cheque-number" className="label">
                  شماره چک
                </label>
                <input
                  id="e-cheque-number"
                  value={chequeNumber}
                  onChange={(event) =>
                    setChequeNumber(event.target.value.replace(/\D/g, "").slice(0, 16))
                  }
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
                <label htmlFor="e-cheque-bank" className="label">
                  بانک صادرکننده
                </label>
                <input
                  id="e-cheque-bank"
                  value={chequeBank}
                  onChange={(event) => setChequeBank(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="e-cheque-owner" className="label">
                  نام و نام خانوادگی صاحب چک
                </label>
                <input
                  id="e-cheque-owner"
                  value={chequeOwner}
                  onChange={(event) => setChequeOwner(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="e-cheque-nid" className="label">
                  کد ملی صاحب چک
                </label>
                <input
                  id="e-cheque-nid"
                  value={chequeNationalId}
                  onChange={(event) =>
                    setChequeNationalId(event.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={10}
                  minLength={10}
                  pattern="[0-9]{10}"
                  required
                />
              </div>
              <div className="field">
                <span className="label">تاریخ چک</span>
                <JalaliDatePicker id="e-cheque-date" value={chequeDate} onChange={setChequeDate} />
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  اختیاری؛ تاریخ سررسید چک.
                </p>
              </div>
            </div>
          )}

          {method === "transfer" && (
            <div className="rounded-2xl border border-plum/15 bg-cream/40 p-4 sm:col-span-2">
              <div className="field">
                <label htmlFor="e-transfer-card" className="label">
                  شماره کارت مقصد
                </label>
                <input
                  id="e-transfer-card"
                  value={transferCardTo}
                  onChange={(event) =>
                    setTransferCardTo(event.target.value.replace(/\D/g, "").slice(0, 16))
                  }
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                  placeholder="۱۶ رقم"
                />
              </div>
            </div>
          )}

          <div className="field sm:col-span-2">
            <span className="label">پیوست (عکس چک یا رسید بانکی)</span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,application/pdf"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadFile(file);
                }}
                className="text-[0.75rem]"
                aria-label="پیوست هزینه"
              />
              {uploading && <span className="text-[0.7rem] text-ink-soft">در حال آپلود…</span>}
              {attachmentUrl && !uploading && (
                <span className="flex items-center gap-2 rounded-full bg-lilac-soft/70 px-3 py-1 text-[0.7rem] text-plum-deep">
                  <a href={attachmentUrl} target="_blank" rel="noreferrer" className="underline">
                    {attachmentName || "فایل پیوست"}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentUrl("");
                      setAttachmentName("");
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                    className="text-red-700/70 hover:text-red-700"
                    aria-label="حذف پیوست"
                  >
                    ✕
                  </button>
                </span>
              )}
            </div>
            <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
              اختیاری؛ عکس یا PDF تا ۵ مگابایت.
            </p>
          </div>

          <div className="field sm:col-span-2">
            <label htmlFor="e-note" className="label">
              توضیح (اختیاری)
            </label>
            <input
              id="e-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input"
            />
          </div>

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || uploading}>
              {busy ? "در حال ثبت…" : "ثبت هزینه"}
            </button>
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
        <div className="flex flex-wrap items-center justify-between border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">فهرست هزینه‌ها</h2>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[0.7rem] text-ink-soft">
              مجموع: {formatMoney(expenses.reduce((sum, row) => sum + row.amount, 0))}
            </span>
            <ExportMenu
              title="فهرست هزینه‌ها"
              fileBase="expenses"
              kind="expenses"
              columns={EXPENSE_EXPORT_COLUMNS}
              rows={visibleExpenses}
              toTextRow={(row) =>
                Object.fromEntries(EXPENSE_EXPORT_COLUMNS.map((c) => [c.key, c.text(row)]))
              }
              toRawRow={(row) =>
                Object.fromEntries(EXPENSE_EXPORT_COLUMNS.map((c) => [c.key, c.raw(row)]))
              }
            />
            <ClearColumnFilters active={hasColumnFilters} onClear={clearFilters} />
          </div>
        </div>
        <div className="border-b border-plum/8 px-5 py-3">
          <DateRangeFilter
            idPrefix="expenses-date"
            from={dateFrom}
            to={dateTo}
            onFromChange={setDateFrom}
            onToChange={setDateTo}
          />
        </div>

        {expenses.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">هزینه‌ای ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium align-top"><span>تاریخ</span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>عنوان</span><span className="mt-1.5 block" style={{minWidth:"140px"}}><ColumnSearchInput label="عنوان" value={qTitle} onChange={setQTitle} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>برند</span><span className="mt-1.5 block" style={{minWidth:"100px"}}><ColumnSearchInput label="برند" value={qBrand} onChange={setQBrand} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>نام فروشگاه</span><span className="mt-1.5 block" style={{minWidth:"110px"}}><ColumnSearchInput label="نام فروشگاه" value={qShop} onChange={setQShop} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>دسته</span><span className="mt-1.5 block" style={{minWidth:"100px"}}><ColumnSelectFilter label="دسته" value={qCategory} onChange={setQCategory} options={categoryFilterOptions} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>تعداد</span><span className="mt-1.5 block" style={{minWidth:"64px"}}><ColumnSearchInput label="تعداد" value={qQuantity} onChange={setQQuantity} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>وزن</span><span className="mt-1.5 block" style={{minWidth:"80px"}}><ColumnSearchInput label="وزن" value={qWeight} onChange={setQWeight} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>مبلغ</span><span className="mt-1.5 block" style={{minWidth:"100px"}}><ColumnSearchInput label="مبلغ" value={qAmount} onChange={setQAmount} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>کارت مبدا</span><span className="mt-1.5 block" style={{minWidth:"110px"}}><ColumnSelectFilter label="کارت مبدا" value={qCard} onChange={setQCard} options={cardFilterOptions} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>ثبت‌کننده</span><span className="mt-1.5 block" style={{minWidth:"110px"}}><ColumnSelectFilter label="ثبت‌کننده" value={qCreator} onChange={setQCreator} options={creatorFilterOptions} /></span></th>
                  <th className="px-4 py-3 text-start font-medium">پیوست</th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {visibleExpenses.length === 0 ? (<tr><td colSpan={12} className="px-6 py-12 text-center text-sm text-ink-soft">هزینه‌ای با این جست‌وجو پیدا نشد.</td></tr>) : visibleExpenses.map((expense) => (
                  <tr key={expense.id} className="text-[0.8rem]">
                    <td className="whitespace-nowrap px-5 py-3 text-ink-soft">
                      {formatFaDate(expense.spentAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{expense.title}</p>
                      {expense.warehouseItemId && expense.warehouseQty > 0 && (
                        <p className="mt-0.5 text-[0.68rem] text-emerald-700">
                          ورود به انبار: {formatQuantity(expense.warehouseQty)}{" "}
                          {warehouseItems.find((item) => item.id === expense.warehouseItemId)?.name ?? ""}
                        </p>
                      )}
                      {expense.note && (
                        <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">{expense.note}</p>
                      )}
                      {expense.method !== "cash" && (
                        <p className="mt-0.5 text-[0.64rem] text-ink-soft/60">
                          {PAYMENT_METHOD_LABELS[expense.method] ?? expense.method}
                          {expense.method === "cheque" && expense.chequeNumber
                            ? ` — چک ${faNumber(Number(expense.chequeNumber))}`
                            : ""}
                          {expense.method === "transfer" && expense.transferCardTo
                            ? ` — کارت مقصد ${expense.transferCardTo}`
                            : ""}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{expense.brand || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{expense.shopName || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-lilac-soft/70 px-2 py-0.5 text-[0.65rem] text-plum-deep">
                        {expense.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {faNumber(expense.quantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{expense.weightNote || "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                      {formatMoney(expense.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {expense.sourceCardName || EXPENSE_SOURCE_LABELS[expense.sourceAccount] || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {expense.createdByName || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {expense.attachmentUrl ? (
                        <a
                          href={expense.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[0.7rem] text-plum underline hover:text-plum-deep"
                        >
                          دیدن فایل
                        </a>
                      ) : (
                        <span className="text-[0.7rem] text-ink-soft/50">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => remove(expense)}
                        className="rounded-lg px-2 py-1 text-[0.7rem] text-red-700/70 hover:bg-red-50"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-plum/8 px-5 py-3 text-[0.68rem] text-ink-soft/70">
          {faNumber(visibleExpenses.length)} ردیف هزینه
        </p>
      </section>
    </div>
  );
}
