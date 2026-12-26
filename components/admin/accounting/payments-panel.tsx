"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { Payment, SourceCard } from "@/lib/accounting/types";
import { PAYMENT_METHOD_LABELS, formatMoney } from "@/lib/accounting/utils";
import {
  ClearColumnFilters,
  ColumnSearchInput,
  ColumnSelectFilter,
  DateRangeFilter,
  distinctValues,
  inDateRange,
  matchesColumnQueries,
} from "@/components/admin/accounting/column-search";

/** Thousands separators for a money input, e.g. 1500000 becomes 1,500,000. */
function moneyText(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

interface InvoiceOption {
  id: string;
  number: number;
  customerName: string;
  balance: number;
}

interface CustomerOption {
  id: string;
  name: string;
  phone: string;
  cardNumber: string;
}

interface PaymentsPanelProps {
  payments: Payment[];
  invoices: InvoiceOption[];
  customers?: CustomerOption[];
  cards?: SourceCard[];
  today: string;
}

export function PaymentsPanel({ payments, invoices, customers = [], cards = [], today }: PaymentsPanelProps) {
  const router = useRouter();
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [invoiceId, setInvoiceId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [destinationCard, setDestinationCard] = useState("");
  const [destinationPhone, setDestinationPhone] = useState("");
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
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [sourceCardId, setSourceCardId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selected = invoices.find((invoice) => invoice.id === invoiceId);
  const selectedCustomer = customers.find((customer) => customer.id === customerId);
  const pickCustomer = (nextId: string) => {
    setCustomerId(nextId);
    const found = customers.find((customer) => customer.id === nextId);
    setDestinationPhone(found?.phone ?? "");
    setDestinationCard(found?.cardNumber ?? "");
  };
  // One search box under each table header; a row must match every filled box.
  // Date is a Jalali range and type/method are drop-downs instead of text boxes.
  const [qType, setQType] = useState("");
  const [qInvoice, setQInvoice] = useState("");
  const [qCustomer, setQCustomer] = useState("");
  const [qMethod, setQMethod] = useState("");
  const [qAmount, setQAmount] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const clearFilters = () => {
    setQType(""); setQInvoice(""); setQCustomer(""); setQMethod(""); setQAmount(""); setDateFrom(""); setDateTo("");
  };
  const hasColumnFilters = [qType, qInvoice, qCustomer, qMethod, qAmount, dateFrom, dateTo].some(Boolean);
  const methodFilterOptions = useMemo(
    () =>
      distinctValues(payments.map((payment) => payment.method)).map((code) => ({
        value: code,
        label: PAYMENT_METHOD_LABELS[code] ?? code,
      })),
    [payments],
  );
  const visiblePayments = useMemo(
    () =>
      payments.filter(
        (payment) =>
          matchesColumnQueries(
            [
              formatFaDate(payment.paidAt) + " " + (payment.createdByName ?? ""),
              payment.direction === "in" ? "دریافت" : "پرداخت",
              payment.allocations.length > 0
                ? "تسویه فاکتورهای " + payment.allocations.map((row) => (row.invoiceNumber ? "#" + faNumber(row.invoiceNumber) : "—")).join("، ") + " " + payment.allocations.map((row) => "#" + faNumber(row.invoiceNumber ?? 0) + ": " + formatMoney(row.amount)).join(" — ")
                : payment.invoiceNumber
                  ? "فاکتور " + faNumber(payment.invoiceNumber)
                  : payment.title,
              (payment.customerName ?? "") + " " + payment.destinationPhone,
              (PAYMENT_METHOD_LABELS[payment.method] ?? payment.method) + " " + payment.chequeNumber + " " + payment.chequeBank + " " + (payment.chequeDate ? formatFaDate(payment.chequeDate) : "") + " " + (payment.sourceCardName ? "کارت: " + payment.sourceCardName : "") + " " + payment.destinationCard + " " + payment.destinationPhone,
              formatMoney(payment.amount),
            ],
            ["", "", qInvoice, qCustomer, "", qAmount],
          ) &&
          inDateRange(payment.paidAt, dateFrom, dateTo) &&
          (!qType || payment.direction === qType) &&
          (!qMethod || payment.method === qMethod),
      ),
    [payments, qInvoice, qCustomer, qAmount, qType, qMethod, dateFrom, dateTo],
  );

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (direction === "in" && !invoiceId) {
      setError("برای ثبت دریافت، فاکتور را انتخاب کنید.");
      return;
    }
    if (direction === "out" && !customerId) {
      setError("برای ثبت پرداخت، مشتری را انتخاب کنید.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          direction,
          invoiceId: direction === "in" ? invoiceId : invoiceId || null,
          customerId: direction === "out" ? customerId : null,
          destinationCard: direction === "out" ? destinationCard : "",
          destinationPhone: direction === "out" ? destinationPhone : "",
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
          title,
          note,
          sourceCardId,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ثبت پرداخت ناموفق بود.");
        return;
      }

      setNotice("پرداخت ثبت شد.");
      setAmount("");
      setChequeNumber("");
      setChequeBank("");
      setChequeOwner("");
      setChequeNationalId("");
      setChequeDate("");
      setTransferCard("");
      setTransferTracking("");
      setTitle("");
      setNote("");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (payment: Payment) => {
    if (!window.confirm("این پرداخت حذف شود؟ وضعیت فاکتور هم بازمحاسبه می‌شود.")) return;

    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/payments?id=${payment.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف پرداخت ناموفق بود.");
        return;
      }
      setNotice("پرداخت حذف شد.");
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
        <h2 className="text-sm font-semibold text-plum-deep">ثبت دریافت / پرداخت</h2>

        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <span className="label">نوع</span>
            <div className="flex gap-2">
              {(["in", "out"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDirection(value)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-[0.8rem] transition ${
                    direction === value
                      ? "border-plum bg-plum text-white"
                      : "border-plum/15 bg-white text-ink-soft hover:border-plum/40"
                  }`}
                >
                  {value === "in" ? "دریافت از مشتری" : "پرداخت"}
                </button>
              ))}
            </div>
          </div>

          {direction === "in" ? (
            <div className="field">
              <label htmlFor="p-invoice" className="label">
                فاکتور
              </label>
              <select
                id="p-invoice"
                value={invoiceId}
                onChange={(event) => setInvoiceId(event.target.value)}
                className="select"
                required
              >
                <option value="">— انتخاب فاکتور —</option>
                {invoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {`#${invoice.number} — ${invoice.customerName} — مانده ${invoice.balance}`}
                  </option>
                ))}
              </select>
              {selected && (
                <p className="text-[0.68rem] text-ink-soft/80">
                  ماندهٔ این فاکتور: {formatMoney(selected.balance)}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="field">
                <label htmlFor="p-customer" className="label">
                  نام مشتری
                </label>
                <select
                  id="p-customer"
                  value={customerId}
                  onChange={(event) => pickCustomer(event.target.value)}
                  className="select"
                  required
                >
                  <option value="">— انتخاب مشتری —</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <p className="text-[0.68rem] text-ink-soft/80">
                    تلفن: {selectedCustomer.phone || "—"}
                    {selectedCustomer.cardNumber ? ` — کارت: ${selectedCustomer.cardNumber}` : ""}
                  </p>
                )}
              </div>
              <div className="field">
                <label htmlFor="p-out-invoice" className="label">
                  فاکتور (اختیاری)
                </label>
                <select
                  id="p-out-invoice"
                  value={invoiceId}
                  onChange={(event) => setInvoiceId(event.target.value)}
                  className="select"
                >
                  <option value="">— بدون فاکتور —</option>
                  {invoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {`#${invoice.number} — ${invoice.customerName}`}
                    </option>
                  ))}
                </select>
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  پرداخت فقط به این فاکتور وصل می‌شود و مانده‌اش را تغییر نمی‌دهد.
                </p>
              </div>
              <div className="field">
                <label htmlFor="p-title" className="label">
                  بابت
                </label>
                <input
                  id="p-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="input"
                  placeholder="مثلاً حق فروش یا هزینهٔ بار"
                />
              </div>
              <div className="field">
                <label htmlFor="p-dest-phone" className="label">
                  شماره تلفن مشتری
                </label>
                <input
                  id="p-dest-phone"
                  value={destinationPhone}
                  onChange={(event) => setDestinationPhone(event.target.value)}
                  className="input"
                  dir="ltr"
                />
              </div>
              <div className="field">
                <label htmlFor="p-dest-card" className="label">
                  کارت مقصد (شماره کارت مشتری)
                </label>
                <input
                  id="p-dest-card"
                  value={destinationCard}
                  onChange={(event) =>
                    setDestinationCard(event.target.value.replace(/\D/g, "").slice(0, 16))
                  }
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                />
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="p-amount" className="label">
              مبلغ (تومان)
            </label>
            <input
              id="p-amount"
              value={moneyText(amount)}
              onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="p-date" className="label">
              تاریخ
            </label>
            <JalaliDatePicker id="p-date" value={paidAt} onChange={setPaidAt} />
          </div>

          <div className="field">
            <label htmlFor="p-method" className="label">
              روش
            </label>
            <select
              id="p-method"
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
            <div className="space-y-4 rounded-2xl border border-plum/15 bg-cream/40 p-4 sm:col-span-2">
              <div className="field">
                <label htmlFor="p-cheque-number" className="label">
                  شماره چک
                </label>
                <input
                  id="p-cheque-number"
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
                <label htmlFor="p-cheque-bank" className="label">
                  بانک صادرکننده
                </label>
                <input
                  id="p-cheque-bank"
                  value={chequeBank}
                  onChange={(event) => setChequeBank(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="p-cheque-owner" className="label">
                  نام و نام خانوادگی صاحب چک
                </label>
                <input
                  id="p-cheque-owner"
                  value={chequeOwner}
                  onChange={(event) => setChequeOwner(event.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="p-cheque-nid" className="label">
                  کد ملی صاحب چک
                </label>
                <input
                  id="p-cheque-nid"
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
                <JalaliDatePicker id="p-cheque-date" value={chequeDate} onChange={setChequeDate} />
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  اختیاری؛ تاریخ سررسید چک.
                </p>
              </div>
            </div>
          )}

          {method === "transfer" && (
            <div className="space-y-4 rounded-2xl border border-plum/15 bg-cream/40 p-4 sm:col-span-2">
              <div className="field">
                <label htmlFor="p-transfer-card" className="label">
                  شماره کارت مبدا
                </label>
                <input
                  id="p-transfer-card"
                  value={transferCard}
                  onChange={(event) => setTransferCard(event.target.value.replace(/\D/g, ""))}
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={16}
                />
              </div>
              <div className="field">
                <label htmlFor="p-transfer-tracking" className="label">
                  شماره پیگیری
                </label>
                <input
                  id="p-transfer-tracking"
                  value={transferTracking}
                  onChange={(event) => setTransferTracking(event.target.value)}
                  className="input"
                  dir="ltr"
                />
              </div>
            </div>
          )}


          <div className="field">
            <label htmlFor="p-card" className="label">
              {direction === "out" ? "کارت مبدا پرداخت" : "کارت مقصد دریافت"}
            </label>
            <select
              id="p-card"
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
              {direction === "out"
                ? "اگر کارت را انتخاب کنید، این پرداخت به‌صورت برداشت از گردش همان کارت ثبت می‌شود."
                : "اگر کارت را انتخاب کنید، این دریافت به‌صورت واریز در گردش همان کارت ثبت می‌شود."}
            </p>
          </div>
          {direction === "in" && (
          <div className="field">
            <label htmlFor="p-note" className="label">
              توضیح (اختیاری)
            </label>
            <input
              id="p-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input"
            />
          </div>
          )}

          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "در حال ثبت…" : "ثبت"}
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

        <p className="mt-4 text-[0.68rem] leading-6 text-ink-soft/80">
          دریافت‌ها با فاکتور گره می‌خورند تا ماندهٔ مشتری خودکار حساب شود. هزینه‌های جاری
          بهتر است در بخش «هزینه‌ها» ثبت شوند.
        </p>
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex items-center justify-between border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">آخرین دریافت و پرداخت‌ها</h2>
          <span className="flex items-center gap-2 text-[0.7rem] text-ink-soft">{faNumber(visiblePayments.length)} ردیف<ClearColumnFilters active={hasColumnFilters} onClear={clearFilters} /></span>
        </div>
        <div className="border-b border-plum/8 px-5 py-3">
          <DateRangeFilter
            idPrefix="payments-date"
            from={dateFrom}
            to={dateTo}
            onFromChange={setDateFrom}
            onToChange={setDateTo}
          />
        </div>

        {payments.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">پرداختی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium align-top"><span>تاریخ</span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>نوع</span><span className="mt-1.5 block" style={{minWidth:"90px"}}><ColumnSelectFilter label="نوع" value={qType} onChange={setQType} options={[{ value: "in", label: "دریافت" }, { value: "out", label: "پرداخت" }]} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>فاکتور / بابت</span><span className="mt-1.5 block" style={{minWidth:"150px"}}><ColumnSearchInput label="فاکتور / بابت" value={qInvoice} onChange={setQInvoice} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>مشتری</span><span className="mt-1.5 block" style={{minWidth:"120px"}}><ColumnSearchInput label="مشتری" value={qCustomer} onChange={setQCustomer} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>روش</span><span className="mt-1.5 block" style={{minWidth:"120px"}}><ColumnSelectFilter label="روش" value={qMethod} onChange={setQMethod} options={methodFilterOptions} /></span></th>
                  <th className="px-4 py-3 text-start font-medium align-top"><span>مبلغ</span><span className="mt-1.5 block" style={{minWidth:"100px"}}><ColumnSearchInput label="مبلغ" value={qAmount} onChange={setQAmount} /></span></th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {visiblePayments.length === 0 ? (<tr><td colSpan={7} className="px-6 py-12 text-center text-sm text-ink-soft">پرداختی با این جست‌وجو پیدا نشد.</td></tr>) : visiblePayments.map((payment) => (
                  <tr key={payment.id} className="text-[0.8rem]">
                    <td className="whitespace-nowrap px-5 py-3 text-ink-soft">
                      {formatFaDate(payment.paidAt)}
                      <span className="block text-[0.64rem] text-ink-soft/60">
                        ثبت‌کننده: {payment.createdByName || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.65rem] ${
                          payment.direction === "in"
                            ? "bg-mint text-goose"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {payment.direction === "in" ? "دریافت" : "پرداخت"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {payment.allocations.length > 0
                        ? `تسویه فاکتورهای ${payment.allocations
                            .map((row) =>
                              row.invoiceNumber ? `#${faNumber(row.invoiceNumber)}` : "—",
                            )
                            .join("، ")}`
                        : payment.invoiceNumber
                          ? `فاکتور ${faNumber(payment.invoiceNumber)}`
                          : payment.title}
                      {payment.allocations.length > 0 && (
                        <span className="block text-[0.65rem] text-ink-soft/70">
                          {payment.allocations
                            .map(
                              (row) =>
                                `#${faNumber(row.invoiceNumber ?? 0)}: ${formatMoney(row.amount)}`,
                            )
                            .join(" — ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {payment.customerName ?? "—"}
                      {payment.destinationPhone && (
                        <span className="block text-[0.65rem] text-ink-soft/70" dir="ltr">
                          {payment.destinationPhone}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                      {payment.method === "cheque" && payment.chequeNumber && (
                        <span className="block text-[0.65rem] text-ink-soft/70">
                          {`چک ${payment.chequeNumber} — ${payment.chequeBank}`}
                          {payment.chequeDate
                            ? ` — تاریخ چک ${formatFaDate(payment.chequeDate)}`
                            : ""}
                        </span>
                      )}
                      {payment.sourceCardName && (
                        <span className="block text-[0.65rem] text-plum">
                          {payment.direction === "out" ? "کارت مبدا پرداخت: " : "کارت مقصد: "}
                          {payment.sourceCardName}
                        </span>
                      )}
                      {payment.destinationCard && (
                        <span className="block text-[0.65rem] text-ink-soft/70" dir="ltr">
                          {`کارت مقصد: ${payment.destinationCard}`}
                        </span>
                      )}
                      {payment.method === "transfer" && payment.transferCard && (
                        <span className="block text-[0.65rem] text-ink-soft/70" dir="ltr">
                          {`${payment.transferCard} — ${payment.transferTracking}`}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                      {formatMoney(payment.amount)}
                    </td>
                    <td className="px-5 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => remove(payment)}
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
      </section>
    </div>
  );
}
