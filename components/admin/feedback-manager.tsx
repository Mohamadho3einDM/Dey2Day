"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDateTime, telHref } from "@/lib/format";
import type { FeedbackMessage } from "@/lib/feedback";

const LOCALE_LABELS: Record<string, string> = {
  fa: "فارسی",
  en: "English",
  ar: "العربية",
};

/** Public «انتقادات و پیشنهادات» messages: read/unread, call, delete. */
export function FeedbackManager({ initial }: { initial: FeedbackMessage[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState<FeedbackMessage[]>(initial);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unread = messages.filter((row) => !row.isRead).length;
  const visible = useMemo(
    () =>
      messages.filter((row) =>
        filter === "all" ? true : filter === "unread" ? !row.isRead : row.isRead,
      ),
    [messages, filter],
  );

  async function patch(id: string, body: { isRead?: boolean; action?: string }) {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "انجام نشد.");
        return;
      }
      setMessages((rows) =>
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
    <div className="mx-auto max-w-4xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">FEEDBACK</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">انتقادات و پیشنهادات</h1>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        پیام‌هایی که مشتریان از دکمهٔ «انتقادات و پیشنهادات» در صفحهٔ اصلی سایت ثبت کرده‌اند.
        {unread > 0 && (
          <span className="ms-1 font-semibold text-plum">
            {faNumber(unread)} پیام خوانده‌نشده دارید.
          </span>
        )}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFilter("all")} className={tabClass(filter === "all")}>
          همه ({faNumber(messages.length)})
        </button>
        <button type="button" onClick={() => setFilter("unread")} className={tabClass(filter === "unread")}>
          خوانده‌نشده ({faNumber(unread)})
        </button>
        <button type="button" onClick={() => setFilter("read")} className={tabClass(filter === "read")}>
          خوانده‌شده ({faNumber(messages.length - unread)})
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.78rem] leading-6 text-red-700">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-6 text-sm text-ink-soft">
          {filter === "unread" ? "پیام خوانده‌نشده‌ای نیست." : "هنوز پیامی ثبت نشده است."}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {visible.map((row) => {
            const name = `${row.firstName} ${row.lastName}`.trim();
            return (
              <li
                key={row.id}
                className={`rounded-3xl border p-5 ${
                  row.isRead ? "border-plum/10 bg-white/70" : "border-plum/25 bg-white shadow-[0_14px_30px_-22px_rgba(74,18,70,0.55)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[0.86rem] font-semibold text-plum-deep">
                      {name || "— بدون نام —"}
                      {!row.isRead && (
                        <span className="rounded-full bg-plum px-2 py-0.5 text-[0.62rem] font-medium text-white">
                          جدید
                        </span>
                      )}
                      <span className="text-[0.66rem] font-normal text-ink-soft/70">
                        {LOCALE_LABELS[row.locale] ?? row.locale}
                      </span>
                    </p>
                    <p className="mt-1 text-[0.7rem] text-ink-soft">
                      {formatFaDateTime(row.createdAt)}
                      {row.phone && (
                        <>
                          {" — "}
                          <a href={telHref(row.phone)} className="font-medium text-plum hover:underline" dir="ltr">
                            {row.phone}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void patch(row.id, { isRead: !row.isRead })}
                      className="rounded-full border border-plum/15 bg-white/80 px-3 py-1.5 text-[0.72rem] text-ink-soft transition hover:text-plum disabled:opacity-50"
                    >
                      {row.isRead ? "خوانده‌نشده کن" : "خواندم"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => {
                        if (window.confirm("این پیام حذف شود؟")) void patch(row.id, { action: "delete" });
                      }}
                      className="rounded-full border border-red-200 bg-white/80 px-3 py-1.5 text-[0.72rem] text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      حذف
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-[0.84rem] leading-7 text-ink">{row.message}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
