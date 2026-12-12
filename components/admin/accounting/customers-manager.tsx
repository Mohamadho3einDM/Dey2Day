"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber } from "@/lib/format";
import type { Customer } from "@/lib/accounting/types";

interface CustomersManagerProps {
  customers: Customer[];
}

interface Draft {
  code: string;
  name: string;
  phone: string;
  address: string;
  note: string;
}

const EMPTY: Draft = { code: "", name: "", phone: "", address: "", note: "" };

function byCode(a: Customer, b: Customer): number {
  return a.code.localeCompare(b.code, "en");
}

export function CustomersManager({ customers: initial }: CustomersManagerProps) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initial);
  const [form, setForm] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
    setError(null);
    setNotice(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (form.name.trim().length < 2) {
      setError("نام مشتری را وارد کنید.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(
        editingId
          ? `/api/admin/accounting/customers/${editingId}`
          : "/api/admin/accounting/customers",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = (await response.json().catch(() => null)) as
        | { customer?: Customer; error?: string }
        | null;

      if (!response.ok || !data?.customer) {
        setError(data?.error ?? "ذخیرهٔ مشتری ناموفق بود.");
        return;
      }

      setCustomers((rows) => {
        const others = rows.filter((row) => row.id !== data.customer!.id);
        return [...others, data.customer!].sort(byCode);
      });
      setNotice(
        editingId
          ? "تغییرات مشتری ذخیره شد."
          : `مشتری «${data.customer.name}» با کد ${data.customer.code} ثبت شد.`,
      );
      setForm(EMPTY);
      setEditingId(null);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const edit = (customer: Customer) => {
    setEditingId(customer.id);
    setForm({
      code: customer.code,
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      note: customer.note,
    });
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (customer: Customer) => {
    setError(null);
    setNotice(null);
    if (
      !window.confirm(
        `مشتری «${customer.name}» از فهرست حذف شود؟ فاکتورها و سابقهٔ حسابش باقی می‌مانند.`,
      )
    )
      return;

    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/customers/${customer.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "حذف مشتری ناموفق بود.");
        return;
      }

      setCustomers((rows) =>
        rows.map((row) => (row.id === customer.id ? { ...row, isDeleted: true } : row)),
      );
      setNotice(`مشتری «${customer.name}» از فهرست حذف شد. سابقه‌اش باقی است.`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (customer: Customer) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ restore: true }),
      });
      const data = (await response.json().catch(() => null)) as
        | { customer?: Customer; error?: string }
        | null;

      if (!response.ok || !data?.customer) {
        setError(data?.error ?? "بازگردانی مشتری ناموفق بود.");
        return;
      }

      setCustomers((rows) =>
        rows.map((row) => (row.id === customer.id ? data.customer! : row)),
      );
      setNotice(`مشتری «${customer.name}» بازگردانده شد.`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const totalDebt = customers.reduce(
    (sum, row) => (row.isDeleted ? sum : sum + Math.max(0, row.balance)),
    0,
  );

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-plum-deep">
            {editingId ? "ویرایش مشتری" : "مشتری تازه"}
          </h2>
          {editingId && (
            <button type="button" onClick={reset} className="text-[0.72rem] text-ink-soft hover:text-plum">
              انصراف از ویرایش
            </button>
          )}
        </div>

        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="c-code" className="label">
              کد مشتری <span className="font-normal text-ink-soft/60">(خالی = خودکار)</span>
            </label>
            <input
              id="c-code"
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
              className="input"
              dir="ltr"
              maxLength={24}
              placeholder="C-1001"
            />
            <p className="text-[0.68rem] leading-5 text-ink-soft/70">
              این کد ثابت می‌ماند و در فاکتور چاپ می‌شود.
            </p>
          </div>
          <div className="field">
            <label htmlFor="c-name" className="label">
              نام مشتری
            </label>
            <input
              id="c-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="input"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="c-phone" className="label">
              شمارهٔ موبایل
            </label>
            <input
              id="c-phone"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              className="input"
              dir="ltr"
            />
          </div>
          <div className="field sm:col-span-2">
            <label htmlFor="c-address" className="label">
              آدرس (اختیاری)
            </label>
            <input
              id="c-address"
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              className="input"
            />
          </div>
          <div className="field sm:col-span-2">
            <label htmlFor="c-note" className="label">
              توضیحات (اختیاری)
            </label>
            <input
              id="c-note"
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
              className="input"
            />
          </div>

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "در حال ذخیره…" : editingId ? "ذخیرهٔ تغییرات" : "ثبت مشتری"}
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">فهرست مشتریان</h2>
          <span className="text-[0.7rem] text-ink-soft">
            {faNumber(customers.length)} مشتری — مجموع طلب {faNumber(totalDebt)} تومان
          </span>
        </div>

        {customers.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">
            هنوز مشتری‌ای ثبت نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">کد</th>
                  <th className="px-4 py-3 text-start font-medium">نام</th>
                  <th className="px-4 py-3 text-start font-medium">تماس</th>
                  <th className="px-4 py-3 text-start font-medium">فاکتورها</th>
                  <th className="px-4 py-3 text-start font-medium">مانده</th>
                  <th className="px-5 py-3 text-end font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className={`text-[0.82rem] ${customer.isDeleted ? "opacity-60" : ""}`}
                  >
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-plum-deep" dir="ltr">
                      {customer.code || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {customer.name}
                        {customer.isDeleted && (
                          <span className="ms-2 rounded-full bg-plum/10 px-2 py-0.5 text-[0.62rem] text-plum/70">
                            حذف‌شده
                          </span>
                        )}
                      </p>
                      {customer.address && (
                        <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">{customer.address}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft" dir="ltr">
                      {customer.phone || "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{faNumber(customer.invoiceCount)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          customer.balance > 0
                            ? "font-medium text-amber-700"
                            : "text-ink-soft"
                        }
                      >
                        {faNumber(customer.balance)} تومان
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => edit(customer)}
                          className="rounded-lg px-2 py-1 text-[0.72rem] text-plum hover:bg-lilac-soft"
                        >
                          ویرایش
                        </button>
                        {customer.isDeleted ? (
                          <button
                            type="button"
                            onClick={() => restore(customer)}
                            disabled={busy}
                            className="rounded-lg px-2 py-1 text-[0.72rem] text-plum hover:bg-lilac-soft disabled:opacity-40"
                          >
                            بازگردانی
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => remove(customer)}
                            disabled={busy}
                            className="rounded-lg px-2 py-1 text-[0.72rem] text-red-700/70 hover:bg-red-50 disabled:opacity-40"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
