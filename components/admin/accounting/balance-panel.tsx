"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { DebtorRow, SourceCard } from "@/lib/accounting/types";
import { PAYMENT_METHOD_LABELS, formatMoney } from "@/lib/accounting/utils";

/** Thousands separators for a money input, e.g. 1500000 becomes 1,500,000. */
function moneyText(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

/** One open invoice of a customer, shown so the owner can settle several at once. */
export interface OpenInvoiceRow {
  id: string;
  number: number;
  customerId: string | null;
  balance: number;
  issueDate: string;
}

interface BalancePanelProps {
  customers: DebtorRow[];
  openInvoices: OpenInvoiceRow[];
  cards?: SourceCard[];
  today: string;
}

/**
 * Settles one customer's whole open balance. A debtor pays in; a creditor
 * gets money back, so the payment goes out of the till.
 */
export function BalancePanel({ customers, openInvoices, cards = [], today }: BalancePanelProps) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState("");
  const [invoiceIds, setInvoiceIds] = useState<string[]>([]);
  const [amount, setAmount] = useState("");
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

  const selected = customers.find((row) => row.id === customerId) ?? null;
  const balance = selected?.balance ?? 0;
  const ownInvoices = openInvoices.filter(
    (invoice) => invoice.customerId === customerId && invoice.balance > 0,
  );
  const pickedTotal = ownInvoices
    .filter((invoice) => invoiceIds.includes(invoice.id))
    .reduce((sum, invoice) => sum + invoice.balance, 0);

  const pick = (id: string) => {
    setCustomerId(id);
    setError(null);
    setNotice(null);
    const row = customers.find((entry) => entry.id === id);
    const invoices = openInvoices.filter(
      (invoice) => invoice.customerId === id && invoice.balance > 0,
    );
    setInvoiceIds(invoices.map((invoice) => invoice.id));
    const total = invoices.reduce((sum, invoice) => sum + invoice.balance, 0);
    setAmount(row ? String(total || Math.abs(row.balance)) : "");
  };

  const toggleInvoice = (id: string) => {
    const next = invoiceIds.includes(id)
      ? invoiceIds.filter((entry) => entry !== id)
      : [...invoiceIds, id];
    setInvoiceIds(next);
    const total = ownInvoices
      .filter((invoice) => next.includes(invoice.id))
      .reduce((sum, invoice) => sum + invoice.balance, 0);
    if (total > 0) setAmount(String(total));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!selected) {
      setError("مشتری را انتخاب کنید.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          direction: selected.balance < 0 ? "out" : "in",
          customerId: selected.id,
          invoiceId: null,
          invoiceIds: selected.balance < 0 ? [] : invoiceIds,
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
          title:
            selected.balance < 0
              ? "تسویه بستانکاری مشتری"
              : "تسویه بدهی مشتری",
          note: "",
          sourceCardId: selected.balance < 0 ? "" : sourceCardId,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت تسویه ناموفق بود.");
        return;
      }

      setNotice(`ماندهٔ «${selected.name}» تسویه شد.`);
      setCustomerId("");
      setInvoiceIds([]);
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

  return (
    <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
      <h2 className="text-sm font-semibold text-plum-deep">تسویه حساب مشتری</h2>
      <p className="mt-1 text-[0.68rem] leading-6 text-ink-soft">
        بدهی یا بستانکاری مشتری را کامل صفر کنید. برای مشتری بستانکار، مبلغ از صندوق به او
        پرداخت می‌شود.
      </p>

      {customers.length === 0 ? (
        <p className="mt-3 text-[0.78rem] text-ink-soft">همهٔ حساب‌ها تسویه‌اند.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field sm:col-span-2">
            <label htmlFor="b-customer" className="label">
              مشتری
            </label>
            <select
              id="b-customer"
              value={customerId}
              onChange={(event) => pick(event.target.value)}
              className="select"
              required
            >
              <option value="">— انتخاب مشتری —</option>
              {customers.map((row) => (
                <option key={row.id} value={row.id}>
                  {`${row.code ? `${row.code} — ` : ""}${row.name} — ${
                    row.balance > 0 ? "بدهکار" : "بستانکار"
                  } ${formatMoney(Math.abs(row.balance))}`}
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="rounded-2xl bg-cream/60 px-4 py-3 text-[0.78rem] sm:col-span-2">
              <span className="text-ink-soft">ماندهٔ فعلی: </span>
              <span
                className={`font-semibold ${
                  balance > 0 ? "text-amber-700" : "text-goose"
                }`}
              >
                {formatMoney(Math.abs(balance))} {balance > 0 ? "(بدهکار)" : "(بستانکار)"}
              </span>
            </div>
          )}

          {selected && ownInvoices.length > 0 && balance > 0 && (
            <div className="rounded-2xl border border-plum/10 bg-white/70 p-4 text-[0.78rem] sm:col-span-2">
              <p className="font-semibold text-plum-deep">
                تجمیع فاکتورها — فاکتورهایی که این پرداخت بابت آن‌هاست
              </p>
              <p className="mt-1 text-[0.68rem] leading-5 text-ink-soft">
                یک پرداخت می‌تواند ماندهٔ چند فاکتور را با هم ببندد. فاکتورهایی را که تسویه
                می‌شوند تیک بزنید.
              </p>
              <ul className="mt-3 divide-y divide-plum/8">
                {ownInvoices.map((invoice) => {
                  const checked = invoiceIds.includes(invoice.id);
                  return (
                    <li key={invoice.id}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 py-2">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInvoice(invoice.id)}
                            className="size-4 rounded border-plum/30"
                          />
                          <span className="text-ink">فاکتور {faNumber(invoice.number)}</span>
                          <span className="text-[0.68rem] text-ink-soft/70">
                            {formatFaDate(invoice.issueDate)}
                          </span>
                        </span>
                        <span className="text-ink-soft">{formatMoney(invoice.balance)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 border-t border-plum/8 pt-2 text-[0.74rem] text-plum-deep">
                جمع فاکتورهای انتخاب‌شده: {formatMoney(pickedTotal)}
              </p>
            </div>
          )}

          <div className="field">
            <label htmlFor="b-amount" className="label">
              مبلغ (تومان)
            </label>
            <input
              id="b-amount"
              value={moneyText(amount)}
              onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="b-date" className="label">
              تاریخ
            </label>
            <JalaliDatePicker id="b-date" value={paidAt} onChange={setPaidAt} />
          </div>

          <div className="field">
            <label htmlFor="b-method" className="label">
              روش
            </label>
            <select
              id="b-method"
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
                <label htmlFor="b-cheque-number" className="label">
                  شماره چک
                </label>
                <input
                  id="b-cheque-number"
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
                <label htmlFor="b-cheque-bank" className="label">
                  بانک صادرکننده
                </label>
                <input
                  id="b-cheque-bank"
                  value={chequeBank}
                  onChange={(event) => setChequeBank(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="b-cheque-owner" className="label">
                  نام و نام خانوادگی صاحب چک
                </label>
                <input
                  id="b-cheque-owner"
                  value={chequeOwner}
                  onChange={(event) => setChequeOwner(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="b-cheque-nid" className="label">
                  کد ملی صاحب چک
                </label>
                <input
                  id="b-cheque-nid"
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
                <JalaliDatePicker id="b-cheque-date" value={chequeDate} onChange={setChequeDate} />
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  اختیاری؛ تاریخ سررسید چک.
                </p>
              </div>
            </div>
          )}

          {method === "transfer" && (
            <div className="space-y-3 rounded-2xl border border-plum/15 bg-cream/40 p-4 sm:col-span-2">
              <div className="field">
                <label htmlFor="b-transfer-card" className="label">
                  شماره کارت مبدا
                </label>
                <input
                  id="b-transfer-card"
                  value={transferCard}
                  onChange={(event) => setTransferCard(event.target.value.replace(/\D/g, ""))}
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                />
              </div>
              <div className="field">
                <label htmlFor="b-transfer-tracking" className="label">
                  شماره پیگیری
                </label>
                <input
                  id="b-transfer-tracking"
                  value={transferTracking}
                  onChange={(event) => setTransferTracking(event.target.value)}
                  className="input"
                  dir="ltr"
                />
              </div>
            </div>
          )}


          <div className="field">
            <label htmlFor="b-card" className="label">
              کارت مقصد دریافت
            </label>
            <select
              id="b-card"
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

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm w-full" disabled={busy}>
              {busy ? "در حال ثبت…" : "ثبت تسویه"}
            </button>
          </div>
        </form>
      )}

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
  );
}
