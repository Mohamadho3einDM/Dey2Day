"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { faNumber, formatFaDate } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type {
  CardTransaction,
  PaymentDirection,
  SourceCard,
} from "@/lib/accounting/types";
import { CARD_TRANSACTION_EXPORT_COLUMNS } from "@/lib/accounting/export-columns";
import { ExportMenu } from "@/components/admin/accounting/export-menu";
import { PAYMENT_METHOD_LABELS, formatMoney } from "@/lib/accounting/utils";

interface CardUserOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface CardsManagerProps {
  cards: SourceCard[];
  users: CardUserOption[];
  today: string;
}

type CardWithTotals = SourceCard & {
  totals?: { deposits: number; withdrawals: number; count: number };
};

const KIND_LABELS: Record<CardTransaction["kind"], string> = {
  expense: "هزینه",
  payment: "دریافت فاکتور",
  manual: "واریز دستی",
  opening: "موجودی افتتاحیه",
};

function moneyInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

export function CardsManager({ cards: initialCards, users, today }: CardsManagerProps) {
  const router = useRouter();
  const [cards, setCards] = useState<CardWithTotals[]>(initialCards);
  const [selectedId, setSelectedId] = useState(initialCards[0]?.id ?? "");
  const [transactions, setTransactions] = useState<CardTransaction[]>([]);
  const [direction, setDirection] = useState<PaymentDirection | "all">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loadingTx, setLoadingTx] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Card form
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [bank, setBank] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ownerUserId, setOwnerUserId] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [cardNote, setCardNote] = useState("");

  // Manual deposit form
  const [depAmount, setDepAmount] = useState("");
  const [depDate, setDepDate] = useState(today);
  const [depTitle, setDepTitle] = useState("");
  const [depMethod, setDepMethod] = useState("cash");
  const [depNote, setDepNote] = useState("");

  const selected = cards.find((card) => card.id === selectedId) ?? null;

  const refreshCards = useCallback(async () => {
    const response = await fetch("/api/admin/accounting/source-cards", { cache: "no-store" });
    const data = (await response.json().catch(() => null)) as
      | { cards?: CardWithTotals[]; error?: string }
      | null;
    const nextCards = data?.cards;
    if (!response.ok || !nextCards) {
      throw new Error(data?.error ?? "بارگذاری کارت‌ها ناموفق بود.");
    }
    setCards(nextCards);
    setSelectedId((prev) =>
      nextCards.some((card) => card.id === prev) ? prev : (nextCards[0]?.id ?? ""),
    );
    return nextCards;
  }, []);

  const loadTransactions = useCallback(async () => {
    if (!selectedId) {
      setTransactions([]);
      return;
    }
    setLoadingTx(true);
    try {
      const params = new URLSearchParams({ cardId: selectedId });
      if (direction !== "all") params.set("direction", direction);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const response = await fetch(
        `/api/admin/accounting/source-cards/transactions?${params.toString()}`,
        { cache: "no-store" },
      );
      const data = (await response.json().catch(() => null)) as
        | { transactions?: CardTransaction[]; error?: string }
        | null;
      if (!response.ok) throw new Error(data?.error ?? "بارگذاری گردش کارت ناموفق بود.");
      setTransactions(data?.transactions ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ارتباط با سرور برقرار نشد.");
    } finally {
      setLoadingTx(false);
    }
  }, [selectedId, direction, from, to]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const resetCardForm = () => {
    setEditingId("");
    setName("");
    setBank("");
    setCardNumber("");
    setAccountNumber("");
    setOwnerUserId("");
    setOpeningBalance("");
    setIsActive(true);
    setCardNote("");
  };

  const startEdit = (card: SourceCard) => {
    setError(null);
    setNotice(null);
    setEditingId(card.id);
    setName(card.name);
    setBank(card.bank);
    setCardNumber(card.cardNumber);
    setAccountNumber(card.accountNumber);
    setOwnerUserId(card.ownerUserId);
    setOpeningBalance(card.openingBalance > 0 ? String(card.openingBalance) : "");
    setIsActive(card.isActive);
    setCardNote(card.note);
  };

  const submitCard = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const payload = {
        name,
        bank,
        cardNumber,
        accountNumber,
        ownerUserId,
        openingBalance,
        isActive,
        note: cardNote,
      };
      const response = editingId
        ? await fetch(`/api/admin/accounting/source-cards?id=${encodeURIComponent(editingId)}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/accounting/source-cards", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
      const data = (await response.json().catch(() => null)) as
        | { card?: SourceCard; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "ثبت کارت ناموفق بود.");
        return;
      }
      setNotice(editingId ? "کارت ویرایش شد." : "کارت تازه تعریف شد.");
      resetCardForm();
      await refreshCards();
      if (data?.card) setSelectedId(data.card.id);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const submitDeposit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!selectedId) {
      setError("ابتدا یک کارت انتخاب کنید.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/source-cards", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "deposit",
          cardId: selectedId,
          amount: depAmount,
          date: depDate,
          title: depTitle,
          method: depMethod,
          note: depNote,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { card?: SourceCard; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "ثبت واریز ناموفق بود.");
        return;
      }
      setNotice("واریز دستی به کارت ثبت شد.");
      setDepAmount("");
      setDepTitle("");
      setDepNote("");
      await refreshCards();
      await loadTransactions();
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const removeTransaction = async (tx: CardTransaction) => {
    if (!window.confirm("این ردیف گردش حذف شود؟ موجودی کارت برمی‌گردد.")) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(
        `/api/admin/accounting/source-cards?id=${encodeURIComponent(tx.id)}&cardId=${encodeURIComponent(selectedId)}`,
        { method: "DELETE" },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف ردیف گردش ناموفق بود.");
        return;
      }
      setNotice("ردیف گردش حذف شد.");
      await refreshCards();
      await loadTransactions();
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const visibleTransactions = transactions;

  return (
    <div className="space-y-6">
      {(error || notice) && (
        <p
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-[0.78rem] leading-6 ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-goose/30 bg-mint/40 text-plum-deep"
          }`}
        >
          {error ?? notice}
        </p>
      )}

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <h2 className="text-sm font-semibold text-plum-deep">
          {editingId ? "ویرایش کارت مبدأ" : "تعریف کارت مبدأ تازه"}
        </h2>

        <form onSubmit={submitCard} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="c-name" className="label">نام کارت *</label>
            <input
              id="c-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="input"
              placeholder="مثلاً حساب پریناز"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="c-owner" className="label">کاربر مسئول کارت</label>
            <select
              id="c-owner"
              value={ownerUserId}
              onChange={(event) => setOwnerUserId(event.target.value)}
              className="select"
            >
              <option value="">— مدیر سیستم (رمز پنل) —</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                  {user.isActive ? "" : " (غیرفعال)"}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
              کاربر مسئول، مالک گردش این کارت است. خالی یعنی کارتِ مدیر سیستم.
            </p>
          </div>

          <div className="field">
            <label htmlFor="c-bank" className="label">بانک</label>
            <input
              id="c-bank"
              value={bank}
              onChange={(event) => setBank(event.target.value)}
              className="input"
              placeholder="مثلاً ملت"
            />
          </div>

          <div className="field">
            <label htmlFor="c-number" className="label">شماره کارت</label>
            <input
              id="c-number"
              value={cardNumber}
              onChange={(event) => setCardNumber(event.target.value.replace(/\D/g, "").slice(0, 19))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              maxLength={19}
              placeholder="۱۶ رقم"
            />
            <p className="mt-1 text-[0.66rem] leading-5 text-ink-soft/70">
              در فهرست‌ها فقط چهار رقم آخر نمایش داده می‌شود.
            </p>
          </div>

          <div className="field">
            <label htmlFor="c-account" className="label">شماره حساب</label>
            <input
              id="c-account"
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 32))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              maxLength={32}
              placeholder="شماره حساب بانکی"
            />
          </div>

          <div className="field">
            <label htmlFor="c-opening" className="label">موجودی افتتاحیه (تومان)</label>
            <input
              id="c-opening"
              value={moneyInput(openingBalance)}
              onChange={(event) => setOpeningBalance(event.target.value.replace(/\D/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              placeholder="۰"
            />
          </div>

          <div className="field">
            <span className="label">وضعیت کارت</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsActive(true)}
                className={`flex-1 rounded-xl border px-3 py-2 text-[0.8rem] transition ${
                  isActive
                    ? "border-plum bg-plum text-white"
                    : "border-plum/15 bg-white text-ink-soft hover:border-plum/40"
                }`}
              >
                فعال
              </button>
              <button
                type="button"
                onClick={() => setIsActive(false)}
                className={`flex-1 rounded-xl border px-3 py-2 text-[0.8rem] transition ${
                  !isActive
                    ? "border-plum bg-plum text-white"
                    : "border-plum/15 bg-white text-ink-soft hover:border-plum/40"
                }`}
              >
                غیرفعال
              </button>
            </div>
          </div>

          <div className="field sm:col-span-2">
            <label htmlFor="c-note" className="label">توضیح (اختیاری)</label>
            <input
              id="c-note"
              value={cardNote}
              onChange={(event) => setCardNote(event.target.value)}
              className="input"
            />
          </div>

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "در حال ثبت…" : editingId ? "ذخیرهٔ تغییرات" : "تعریف کارت"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetCardForm}
                className="btn btn-ghost btn-sm"
                disabled={busy}
              >
                لغو ویرایش
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">کارت‌های تعریف‌شده و موجودی آن‌ها</h2>
          <p className="mt-1 text-[0.68rem] leading-6 text-ink-soft">
            موجودی = موجودی افتتاحیه + واریزها − برداشت‌ها. با انتخاب هر کارت، گردش همان کارت جدا نشان داده می‌شود.
          </p>
        </div>

        {cards.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">
            هنوز کارتی تعریف نشده است. کارت اول را با فرم بالا بسازید.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">نام کارت</th>
                  <th className="px-4 py-3 text-start font-medium">شماره کارت</th>
                  <th className="px-4 py-3 text-start font-medium">شماره حساب</th>
                  <th className="px-4 py-3 text-start font-medium">کاربر مسئول</th>
                  <th className="px-4 py-3 text-start font-medium">موجودی افتتاحیه</th>
                  <th className="px-4 py-3 text-start font-medium">موجودی فعلی</th>
                  <th className="px-4 py-3 text-start font-medium">واریز / برداشت کل</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {cards.map((card) => {
                  const active = card.id === selectedId;
                  return (
                    <tr
                      key={card.id}
                      className={`cursor-pointer text-[0.8rem] ${active ? "bg-lilac-soft/50" : "hover:bg-cream/40"}`}
                      onClick={() => setSelectedId(card.id)}
                    >
                      <td className="px-5 py-3">
                        <span className="font-medium text-ink">{card.name}</span>
                        {card.bank && (
                          <span className="block text-[0.66rem] text-ink-soft/70">{card.bank}</span>
                        )}
                        {active && (
                          <span className="block text-[0.64rem] font-medium text-plum">
                            گردش این کارت پایین نشان داده می‌شود
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft" dir="ltr">
                        {card.cardMasked || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft" dir="ltr">
                        {card.accountNumber || "—"}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{card.ownerName || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {formatMoney(card.openingBalance)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-plum-deep">
                        {formatMoney(card.balance)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {card.totals
                          ? `${formatMoney(card.totals.deposits)} / ${formatMoney(card.totals.withdrawals)}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.65rem] ${
                            card.isActive ? "bg-mint text-goose" : "bg-red-50 text-red-700"
                          }`}
                        >
                          {card.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-end">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            startEdit(card);
                          }}
                          className="rounded-lg px-2 py-1 text-[0.7rem] text-plum hover:bg-lilac-soft"
                        >
                          ویرایش
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <>
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-plum-deep">
                  واریز دستی به «{selected.name}»
                </h2>
                <p className="mt-1 text-[0.68rem] leading-6 text-ink-soft">
                  موجودی فعلی این کارت: {formatMoney(selected.balance)} تومان
                  {!selected.isActive && " — این کارت غیرفعال است و واریز جدید نمی‌پذیرد."}
                </p>
              </div>
            </div>

            <form onSubmit={submitDeposit} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="field">
                <label htmlFor="d-amount" className="label">مبلغ واریز (تومان) *</label>
                <input
                  id="d-amount"
                  value={moneyInput(depAmount)}
                  onChange={(event) => setDepAmount(event.target.value.replace(/\D/g, ""))}
                  className="input"
                  dir="ltr"
                  inputMode="numeric"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="d-date" className="label">تاریخ واریز</label>
                <JalaliDatePicker id="d-date" value={depDate} onChange={setDepDate} />
              </div>

              <div className="field">
                <label htmlFor="d-title" className="label">عنوان</label>
                <input
                  id="d-title"
                  value={depTitle}
                  onChange={(event) => setDepTitle(event.target.value)}
                  className="input"
                  placeholder="مثلاً شارژ تنخواه"
                />
              </div>

              <div className="field">
                <label htmlFor="d-method" className="label">روش</label>
                <select
                  id="d-method"
                  value={depMethod}
                  onChange={(event) => setDepMethod(event.target.value)}
                  className="select"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="field sm:col-span-2">
                <label htmlFor="d-note" className="label">توضیح (اختیاری)</label>
                <input
                  id="d-note"
                  value={depNote}
                  onChange={(event) => setDepNote(event.target.value)}
                  className="input"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={busy || !selected.isActive}
                >
                  {busy ? "در حال ثبت…" : "ثبت واریز دستی"}
                </button>
              </div>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-plum/8 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-plum-deep">
                  گردش «{selected.name}»
                </h2>
                <p className="mt-1 text-[0.68rem] text-ink-soft">
                  {faNumber(visibleTransactions.length)} ردیف — واریزها از دریافت فاکتور و واریز دستی، برداشت‌ها از هزینه‌ها می‌آیند.
                </p>
              </div>
              <ExportMenu
                title={`گردش کارت ${selected.name}`}
                fileBase={`card-${selected.id.slice(0, 8)}`}
                kind="cards"
                columns={CARD_TRANSACTION_EXPORT_COLUMNS}
                rows={visibleTransactions}
                toTextRow={(row) =>
                  Object.fromEntries(CARD_TRANSACTION_EXPORT_COLUMNS.map((c) => [c.key, c.text(row)]))
                }
                toRawRow={(row) =>
                  Object.fromEntries(CARD_TRANSACTION_EXPORT_COLUMNS.map((c) => [c.key, c.raw(row)]))
                }
                disabled={visibleTransactions.length === 0}
              />
            </div>

            <div className="flex flex-wrap items-end gap-3 border-b border-plum/8 bg-cream/40 px-5 py-4">
              <div className="field">
                <span className="label">نوع تراکنش</span>
                <div className="flex gap-2">
                  {(
                    [
                      { value: "all", label: "همه" },
                      { value: "in", label: "واریز" },
                      { value: "out", label: "برداشت" },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setDirection(option.value)}
                      className={`rounded-xl border px-3 py-2 text-[0.76rem] transition ${
                        direction === option.value
                          ? "border-plum bg-plum text-white"
                          : "border-plum/15 bg-white text-ink-soft hover:border-plum/40"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="label">از تاریخ</span>
                <JalaliDatePicker id="tx-from" value={from} onChange={setFrom} />
              </div>

              <div className="field">
                <span className="label">تا تاریخ</span>
                <JalaliDatePicker id="tx-to" value={to} onChange={setTo} />
              </div>

              {(from || to) && (
                <button
                  type="button"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  حذف بازه
                </button>
              )}
            </div>

            {loadingTx ? (
              <p className="px-6 py-12 text-center text-sm text-ink-soft">در حال بارگذاری گردش…</p>
            ) : visibleTransactions.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-ink-soft">
                برای این کارت در این بازه تراکنشی ثبت نشده است.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse">
                  <thead>
                    <tr className="text-[0.68rem] text-ink-soft/70">
                      <th className="px-5 py-3 text-start font-medium">تاریخ</th>
                      <th className="px-4 py-3 text-start font-medium">نوع</th>
                      <th className="px-4 py-3 text-start font-medium">منشأ</th>
                      <th className="px-4 py-3 text-start font-medium">عنوان / مربوط به</th>
                      <th className="px-4 py-3 text-start font-medium">روش</th>
                      <th className="px-4 py-3 text-start font-medium">مبلغ</th>
                      <th className="px-4 py-3 text-start font-medium">گردش خالص</th>
                      <th className="px-4 py-3 text-start font-medium">ثبت‌کننده</th>
                      <th className="px-5 py-3 text-end font-medium" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-plum/6">
                    {visibleTransactions.map((tx) => (
                      <tr key={tx.id} className="text-[0.8rem]">
                        <td className="whitespace-nowrap px-5 py-3 text-ink-soft">
                          {formatFaDate(tx.date)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[0.65rem] ${
                              tx.direction === "in" ? "bg-mint text-goose" : "bg-red-50 text-red-700"
                            }`}
                          >
                            {tx.direction === "in" ? "واریز" : "برداشت"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{KIND_LABELS[tx.kind] ?? tx.kind}</td>
                        <td className="px-4 py-3 text-ink">
                          <p>{tx.title}</p>
                          {tx.refLabel && (
                            <span className="block text-[0.65rem] text-ink-soft/70">{tx.refLabel}</span>
                          )}
                          {tx.note && (
                            <span className="block text-[0.65rem] text-ink-soft/70">{tx.note}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-ink-soft">
                          {tx.method ? (PAYMENT_METHOD_LABELS[tx.method] ?? tx.method) : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                          {formatMoney(tx.amount)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 font-medium ${
                            tx.signedAmount >= 0 ? "text-goose" : "text-red-700"
                          }`}
                        >
                          {tx.signedAmount >= 0 ? "+" : "−"}
                          {formatMoney(Math.abs(tx.signedAmount))}
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{tx.createdByName || "—"}</td>
                        <td className="px-5 py-3 text-end">
                          {tx.kind === "manual" && !tx.id.startsWith("legacy-") && (
                            <button
                              type="button"
                              onClick={() => void removeTransaction(tx)}
                              disabled={busy}
                              className="rounded-lg px-2 py-1 text-[0.7rem] text-red-700/70 hover:bg-red-50"
                            >
                              حذف
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="border-t border-plum/8 px-5 py-3 text-[0.68rem] leading-6 text-ink-soft/80">
              ردیف‌های هزینه و دریافت فاکتور از بخش مربوط حذف می‌شوند؛ اینجا فقط واریز دستی قابل حذف است.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
