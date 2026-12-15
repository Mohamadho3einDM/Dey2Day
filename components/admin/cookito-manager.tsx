"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDateTime, telHref } from "@/lib/format";
import { toppingLabel } from "@/lib/cookito-toppings";
import type { CookieEntry } from "@/lib/cookito";

const LOCALE_LABELS: Record<string, string> = {
  fa: "فارسی",
  en: "English",
  ar: "العربية",
};

/** «کوکیتو» draw entries: name, phone, toppings, date. Read/unread, call, delete. */
export function CookitoManager({ initial }: { initial: CookieEntry[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState<CookieEntry[]>(initial);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
                            {toppingLabel(id, "fa")}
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
    </div>
  );
}
