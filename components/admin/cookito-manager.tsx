"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDateTime, telHref } from "@/lib/format";
import { normalizeMobilePhone, toppingLabel } from "@/lib/cookito-toppings";
import type { CookieDraw, CookieEntry } from "@/lib/cookito";
import { cookitoToppingLabel, parseCookitoConfig } from "@/lib/cookito-config";
import type { CookitoConfig } from "@/lib/cookito-config";

const LOCALE_LABELS: Record<string, string> = {
  fa: "فارسی",
  en: "English",
  ar: "العربية",
};

/** «کوکیتو» draw entries: name, phone, toppings, date. Random draw, read/unread, call, delete. */
export function CookitoManager({
  initial,
  initialDraws = [],
  initialConfig,
}: {
  initial: CookieEntry[];
  initialDraws?: CookieDraw[];
  initialConfig?: CookitoConfig;
}) {
  const config = useMemo(
    () => initialConfig ?? parseCookitoConfig(""),
    [initialConfig],
  );
  const toppingText = (toppingIds: string[]) =>
    toppingIds.map((id) => cookitoToppingLabel(config.toppings, id, "fa")).join("، ");
  const router = useRouter();
  const [entries, setEntries] = useState<CookieEntry[]>(initial);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draws, setDraws] = useState<CookieDraw[]>(initialDraws);
  const [winner, setWinner] = useState<CookieEntry | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [spinning, setSpinning] = useState<string | null>(null);

  const unread = entries.filter((row) => !row.isRead).length;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((row) => {
      if (filter === "unread" && row.isRead) return false;
      if (filter === "read" && !row.isRead) return false;
      if (!q) return true;
      const haystack = `${row.name} ${row.phone} ${row.toppingsText}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, filter, query]);

  async function runDraw() {
    if (drawing) return;
    if (entries.length === 0) {
      setError("ثبتی برای قرعه‌کشی نیست.");
      return;
    }
    const pool = entries;
    // One ticket per mobile number, in whatever format it was typed.
    const byPhone = new Map<string, CookieEntry>();
    for (const entry of pool) {
      const key = normalizeMobilePhone(entry.phone) || entry.id;
      if (!byPhone.has(key)) byPhone.set(key, entry);
    }
    const tickets = [...byPhone.values()];
    if (!window.confirm(
      `قرعه‌کشی اجرا شود؟ یک برنده از میان ${tickets.length} شمارهٔ یکتا انتخاب می‌شود و فهرست برای قرعهٔ بعدی خالی می‌شود.`,
    )) return;

    setDrawing(true);
    setWinner(null);
    setError(null);
    // Short spin so the pick feels random; the server result is final.
    const spin = window.setInterval(() => {
      setSpinning(tickets[Math.floor(Math.random() * tickets.length)]?.id ?? null);
    }, 90);
    try {
      const response = await fetch("/api/admin/cookito", { method: "POST" });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        draw?: { winner?: CookieEntry | null } & CookieDraw;
      } | null;
      if (!response.ok || !data?.draw) {
        setError(data?.error ?? "قرعه‌کشی انجام نشد.");
        return;
      }
      setWinner(data.draw.winner ?? null);
      setDraws((rows) => [data.draw!, ...rows]);
      setEntries([]);
      setFilter("all");
      setQuery("");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      window.clearInterval(spin);
      setSpinning(null);
      setDrawing(false);
      router.refresh();
    }
  }

  const spinEntry = spinning ? entries.find((row) => row.id === spinning) ?? null : null;

  async function patch(id: string, body: { isRead?: boolean; action?: string }) {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch("/api/admin/cookito", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "انجام نشد.");
        return;
      }
      setEntries((rows) =>
        body.action === "delete"
          ? rows.filter((row) => row.id !== id)
          : rows.map((row) => (row.id === id ? { ...row, isRead: body.isRead ?? row.isRead } : row)),
      );
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusyId(null);
      router.refresh();
    }
  }

  const tabClass = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-[0.76rem] transition ${
      active ? "bg-plum text-white" : "border border-plum/15 bg-white/70 text-ink-soft hover:text-plum"
    }`;

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">COOKITO — DRAW</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">ثبت‌های کوکیتو</h1>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        کوکی‌هایی که مشتریان در صفحهٔ «کوکی خودتو بساز» برای قرعه‌کشی ثبت کرده‌اند؛
        با نام، شمارهٔ تماس، تاپینگ‌ها و تاریخ ثبت.
        {unread > 0 && (
          <span className="ms-1 font-semibold text-plum">
            {faNumber(unread)} ثبت خوانده‌نشده دارید.
          </span>
        )}
      </p>

      <section className="mt-6 rounded-3xl border border-plum/15 bg-gradient-to-br from-lilac-soft/70 via-white to-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold tracking-[0.24em] text-plum/70">RANDOM DRAW</p>
            <h2 className="mt-1 text-[1.05rem] font-semibold text-plum-deep">قرعه‌کشی تصادفی</h2>
            <p className="mt-1 max-w-xl text-[0.78rem] leading-6 text-ink-soft">
              از ثبت‌های جاری یک برنده انتخاب می‌شود. هر شمارهٔ موبایل در هر قرعه‌کشی فقط یک‌بار شرکت می‌کند.
              بعد از قرعه‌کشی، فهرست خالی می‌شود و برای دفعهٔ بعد از نو پر می‌شود.
            </p>
          </div>
          <button
            type="button"
            disabled={drawing || entries.length === 0}
            onClick={() => void runDraw()}
            className="rounded-full bg-plum px-5 py-2.5 text-[0.82rem] font-semibold text-white shadow-[0_14px_28px_-16px_rgba(128,0,128,0.9)] transition hover:bg-plum-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {drawing ? "در حال قرعه‌کشی…" : "اجرای قرعه‌کشی"}
          </button>
        </div>

        {winner ? (
          <div className="mt-4 rounded-2xl border border-plum/20 bg-white p-4">
            <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-plum/80">برندهٔ قرعه‌کشی</p>
            <p className="mt-1 text-[1rem] font-bold text-plum-deep">{winner.name || "— بدون نام —"}</p>
            <p className="mt-0.5">
              {winner.phone ? (
                <a href={telHref(winner.phone)} className="text-[0.9rem] font-medium text-plum hover:underline" dir="ltr">
                  {winner.phone}
                </a>
              ) : (
                <span className="text-ink-soft">— بدون شماره —</span>
              )}
            </p>
            {winner.toppingIds.length > 0 && (
              <p className="mt-1 text-[0.78rem] text-ink-soft">
                تاپینگ‌ها: {toppingText(winner.toppingIds)}
              </p>
            )}
          </div>
        ) : spinEntry ? (
          <div className="mt-4 rounded-2xl border border-dashed border-plum/30 bg-white/80 p-4" aria-live="polite">
            <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-plum/70">در حال انتخاب…</p>
            <p className="mt-1 text-[0.95rem] font-semibold text-plum-deep">{spinEntry.name || "— بدون نام —"}</p>
            {spinEntry.phone && (
              <p className="text-[0.85rem] text-plum" dir="ltr">{spinEntry.phone}</p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-[0.78rem] text-ink-soft">
            {entries.length === 0
              ? "هنوز ثبتی نیست؛ بعد از اولین ثبت، دکمهٔ قرعه‌کشی فعال می‌شود."
              : `${faNumber(entries.length)} ثبت در فهرست جاری است.`}
          </p>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFilter("all")} className={tabClass(filter === "all")}>
          همه ({faNumber(entries.length)})
        </button>
        <button type="button" onClick={() => setFilter("unread")} className={tabClass(filter === "unread")}>
          خوانده‌نشده ({faNumber(unread)})
        </button>
        <button type="button" onClick={() => setFilter("read")} className={tabClass(filter === "read")}>
          خوانده‌شده ({faNumber(entries.length - unread)})
        </button>
        <label className="ms-auto w-full sm:w-64">
          <span className="sr-only">جست‌وجو در نام، شماره تماس و تاپینگ‌ها</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جست‌وجو: نام، شماره یا تاپینگ…"
            className="w-full rounded-full border border-plum/15 bg-white/80 px-3.5 py-1.5 text-[0.76rem] text-ink outline-none transition focus:border-plum/40"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.78rem] leading-6 text-red-700">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-6 text-sm text-ink-soft">
          {query
            ? "ثبتی با این جست‌وجو پیدا نشد."
            : filter === "unread"
              ? "ثبت خوانده‌نشده‌ای نیست."
              : "هنوز کوکی‌ای برای قرعه‌کشی ثبت نشده است."}
        </p>
      ) : (
        <div className="mt-5 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-start">
              <thead>
                <tr className="border-b border-plum/8 text-[0.68rem] text-ink-soft/80">
                  <th className="px-5 py-3 text-start font-medium">نام</th>
                  <th className="px-4 py-3 text-start font-medium">شماره تماس</th>
                  <th className="px-4 py-3 text-start font-medium">تاپینگ‌ها</th>
                  <th className="px-4 py-3 text-start font-medium">تاریخ ثبت</th>
                  <th className="px-5 py-3 text-end font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {visible.map((row) => (
                  <tr key={row.id} className={`align-top transition hover:bg-cream/60 ${row.isRead ? "" : "bg-lilac-soft/30"}`}>
                    <td className="px-5 py-3.5">
                      <p className="flex flex-wrap items-center gap-2 text-[0.84rem] font-semibold text-plum-deep">
                        {row.name || "— بدون نام —"}
                        {!row.isRead && (
                          <span className="rounded-full bg-plum px-2 py-0.5 text-[0.62rem] font-medium text-white">
                            جدید
                          </span>
                        )}
                        <span className="text-[0.66rem] font-normal text-ink-soft/70">
                          {LOCALE_LABELS[row.locale] ?? row.locale}
                        </span>
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {row.phone ? (
                        <a href={telHref(row.phone)} className="text-[0.8rem] font-medium text-plum hover:underline" dir="ltr">
                          {row.phone}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {row.toppingIds.map((id) => (
                          <span key={id} className="rounded-full bg-lilac-soft/70 px-2.5 py-0.5 text-[0.7rem] text-plum-deep">
                            {cookitoToppingLabel(config.toppings, id, "fa")}
                          </span>
                        ))}
                        {row.toppingIds.length === 0 && row.toppingsText && (
                          <span className="text-[0.78rem] text-ink-soft">{row.toppingsText}</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[0.74rem] text-ink-soft">
                      {formatFaDateTime(row.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => void patch(row.id, { isRead: !row.isRead })}
                          className="rounded-full border border-plum/15 bg-white/80 px-3 py-1.5 text-[0.72rem] whitespace-nowrap text-ink-soft transition hover:text-plum disabled:opacity-50"
                        >
                          {row.isRead ? "خوانده‌نشده کن" : "خواندم"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => {
                            if (window.confirm("این ثبت کوکیتو حذف شود؟")) void patch(row.id, { action: "delete" });
                          }}
                          className="rounded-full border border-red-200 bg-white/80 px-3 py-1.5 text-[0.72rem] text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {draws.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[1rem] font-semibold text-plum-deep">برنده‌های قبلی</h2>
          <ul className="mt-3 space-y-2">
            {draws.map((draw) => (
              <li
                key={draw.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-plum/10 bg-white/70 px-4 py-3"
              >
                <span className="text-[0.84rem] font-semibold text-plum-deep">
                  {draw.winnerName || "— بدون نام —"}
                </span>
                {draw.winnerPhone && (
                  <a href={telHref(draw.winnerPhone)} className="text-[0.8rem] font-medium text-plum hover:underline" dir="ltr">
                    {draw.winnerPhone}
                  </a>
                )}
                <span className="text-[0.7rem] text-ink-soft">
                  {formatFaDateTime(draw.createdAt)} — از میان {faNumber(draw.entryCount)} شماره
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
