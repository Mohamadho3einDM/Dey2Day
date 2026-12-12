"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import type { Expense } from "@/lib/accounting/types";
import { PAYMENT_METHOD_LABELS, formatMoney } from "@/lib/accounting/utils";

interface ExpensesManagerProps {
  expenses: Expense[];
  categories: string[];
  today: string;
}

export function ExpensesManager({ expenses, categories, today }: ExpensesManagerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "سایر");
  const [amount, setAmount] = useState("");
  const [spentAt, setSpentAt] = useState(today);
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/accounting/expenses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, category, amount, spentAt, method, note }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت هزینه ناموفق بود.");
        return;
      }

      setNotice("هزینه ثبت شد.");
      setTitle("");
      setAmount("");
      setNote("");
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
          <div className="field sm:col-span-2">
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
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="input"
              dir="ltr"
              inputMode="numeric"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="e-date" className="label">
              تاریخ
            </label>
            <input
              id="e-date"
              type="date"
              value={spentAt}
              onChange={(event) => setSpentAt(event.target.value)}
              className="input"
              dir="ltr"
            />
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
              {Object.entries(PAYMENT_METHOD_LABELS)
                .filter(([value]) => value !== "cheque")
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </select>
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
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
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
        <div className="flex items-center justify-between border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">فهرست هزینه‌ها</h2>
          <span className="text-[0.7rem] text-ink-soft">
            مجموع: {formatMoney(expenses.reduce((sum, row) => sum + row.amount, 0))}
          </span>
        </div>

        {expenses.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">هزینه‌ای ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">تاریخ</th>
                  <th className="px-4 py-3 text-start font-medium">عنوان</th>
                  <th className="px-4 py-3 text-start font-medium">دسته</th>
                  <th className="px-4 py-3 text-start font-medium">مبلغ</th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="text-[0.8rem]">
                    <td className="whitespace-nowrap px-5 py-3 text-ink-soft">
                      {formatFaDate(expense.spentAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{expense.title}</p>
                      {expense.note && (
                        <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">{expense.note}</p>
                      )}
                      <p className="mt-0.5 text-[0.64rem] text-ink-soft/60">
                        ثبت‌کننده: {expense.createdByName || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-lilac-soft/70 px-2 py-0.5 text-[0.65rem] text-plum-deep">
                        {expense.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                      {formatMoney(expense.amount)}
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
          {faNumber(expenses.length)} ردیف هزینه
        </p>
      </section>
    </div>
  );
}
