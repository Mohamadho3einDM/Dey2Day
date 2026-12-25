"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { InvoiceStatus, SourceCard } from "@/lib/accounting/types";
import {
  INVOICE_NEXT_STATUSES,
  INVOICE_STATUS_ACTION_LABELS,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatMoney,
} from "@/lib/accounting/utils";

/** Thousands separators for a money input, e.g. 1500000 becomes 1,500,000. */
function moneyText(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

interface InvoiceActionsProps {
  cards?: SourceCard[];
  invoiceId: string;
  status: InvoiceStatus;
  remaining: number;
  today: string;
  canCancel: boolean;
  canDelete: boolean;
}

export function InvoiceActions({
  cards = [],
  invoiceId,
  status,
  remaining,
  today,
  canCancel,
  canDelete,
}: InvoiceActionsProps) {
  const router = useRouter();
  const [amount, setAmount] = useState(remaining > 0 ? String(remaining) : "");
  const [method, setMethod] = useState("cash");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [chequeOwner, setChequeOwner] = useState("");
  const [chequeNationalId, setChequeNationalId] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [transferCard, setTransferCard] = useState("");
  const [transferTracking, setTransferTracking] = useState("");
  const [paidAt, setPaidAt] = useState(today);
  const [sourceCardId, setSourceCardId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const addPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          direction: "in",
          invoiceId,
          amount,
          method,
          chequeNumber,
          chequeBank,
          chequeOwner,
          chequeNationalId,
          chequeDate,
          transferCard,
          transferTracking,
          paidAt,
          sourceCardId,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت دریافت ناموفق بود.");
        return;
      }
      setNotice("دریافت ثبت شد و وضعیت فاکتور به‌روز شد.");
      setAmount("");
      setChequeNumber("");
      setChequeBank("");
      setChequeOwner("");
      setChequeNationalId("");
      setChequeDate("");
      setTransferCard("");
      setTransferTracking("");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const nextStatuses = (INVOICE_NEXT_STATUSES[status] ?? []).filter(
    (next) => next !== "canceled",
  );

  const changeStatus = async (nextStatus: string) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "status", status: nextStatus }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "تغییر وضعیت فاکتور ناموفق بود.");
        return;
      }
      setNotice(
        `وضعیت فاکتور به «${INVOICE_STATUS_LABELS[nextStatus] ?? nextStatus}» تغییر کرد.`,
      );
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!window.confirm("فاکتور لغو شود؟ این کار برگشت‌پذیر نیست.")) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "لغو فاکتور ناموفق بود.");
        return;
      }
      setNotice("فاکتور لغو شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("این پیش‌نویس حذف شود؟")) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/invoices/${invoiceId}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف فاکتور ناموفق بود.");
        return;
      }
      router.push("/admin/accounting/invoices");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {remaining > 0 && (
        <form onSubmit={addPayment} className="space-y-3 rounded-2xl bg-white/80 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[0.82rem] font-semibold text-plum-deep">ثبت دریافت</p>
            <span className="text-[0.7rem] text-ink-soft">مانده: {formatMoney(remaining)}</span>
          </div>

          <div className="field">
            <label htmlFor="pay-amount" className="label">
              مبلغ (تومان)
            </label>
            <input
              id="pay-amount"
              value={moneyText(amount)}
              onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="pay-method" className="label">
                روش
              </label>
              <select
                id="pay-method"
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

            <div className="field">
              <label htmlFor="pay-date" className="label">
                تاریخ
              </label>
              <JalaliDatePicker id="pay-date" value={paidAt} onChange={setPaidAt} />
            </div>
          </div>

          {method === "cheque" && (
            <div className="space-y-3 rounded-2xl border border-plum/15 bg-cream/40 p-3.5">
              <div className="field">
                <label htmlFor="pay-cheque-number" className="label">
                  شماره چک
                </label>
                <input
                  id="pay-cheque-number"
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
                <label htmlFor="pay-cheque-bank" className="label">
                  بانک صادرکننده
                </label>
                <input
                  id="pay-cheque-bank"
                  value={chequeBank}
                  onChange={(event) => setChequeBank(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pay-cheque-owner" className="label">
                  نام و نام خانوادگی صاحب چک
                </label>
                <input
                  id="pay-cheque-owner"
                  value={chequeOwner}
                  onChange={(event) => setChequeOwner(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pay-cheque-nid" className="label">
                  کد ملی صاحب چک
                </label>
                <input
                  id="pay-cheque-nid"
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
              <div className="field">
                <span className="label">تاریخ چک</span>
                <JalaliDatePicker id="pay-cheque-date" value={chequeDate} onChange={setChequeDate} />
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  اختیاری؛ تاریخ سررسید چک.
                </p>
              </div>
            </div>
          )}

          {method === "transfer" && (
            <div className="space-y-3 rounded-2xl border border-plum/15 bg-cream/40 p-3.5">
              <div className="field">
                <label htmlFor="pay-transfer-card" className="label">
                  شماره کارت مبدا
                </label>
                <input
                  id="pay-transfer-card"
                  value={transferCard}
                  onChange={(event) => setTransferCard(event.target.value.replace(/\D/g, ""))}
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                />
              </div>
              <div className="field">
                <label htmlFor="pay-transfer-tracking" className="label">
                  شماره پیگیری
                </label>
                <input
                  id="pay-transfer-tracking"
                  value={transferTracking}
                  onChange={(event) => setTransferTracking(event.target.value)}
                  className="input"
                  dir="ltr"
                />
              </div>
            </div>
          )}


          <div className="field">
            <label htmlFor="pay-card" className="label">
              کارت مقصد دریافت
            </label>
            <select
              id="pay-card"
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

          <button type="submit" className="btn btn-primary btn-sm w-full" disabled={busy}>
            {busy ? "در حال ثبت…" : "ثبت دریافت"}
          </button>
        </form>
      )}

      {nextStatuses.length > 0 && (
        <div className="rounded-2xl bg-white/80 p-4">
          <p className="text-[0.82rem] font-semibold text-plum-deep">تغییر وضعیت</p>
          <p className="mt-1 text-[0.68rem] text-ink-soft">
            وضعیت فعلی: {INVOICE_STATUS_LABELS[status] ?? status}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {nextStatuses.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                onClick={() => changeStatus(nextStatus)}
                disabled={busy}
                className="btn btn-primary btn-sm"
              >
                {INVOICE_STATUS_ACTION_LABELS[nextStatus] ?? nextStatus}
              </button>
            ))}
          </div>
        </div>
      )}

      {(error || notice) && (
        <p
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-[0.76rem] leading-6 ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-goose/30 bg-mint/40 text-plum-deep"
          }`}
        >
          {error ?? notice}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canCancel && (
          <button type="button" onClick={cancel} disabled={busy} className="btn btn-danger btn-sm">
            لغو فاکتور
          </button>
        )}
        {canDelete && (
          <button type="button" onClick={remove} disabled={busy} className="btn btn-danger btn-sm">
            حذف پیش‌نویس
          </button>
        )}
      </div>
    </div>
  );
}
