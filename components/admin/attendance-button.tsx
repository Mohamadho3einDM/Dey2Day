"use client";

import { useCallback, useEffect, useState } from "react";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type { AttendanceRecord } from "@/lib/attendance";
import { faNumber, formatFaDate } from "@/lib/format";
import { formatJalaliDate } from "@/lib/jalali";

interface AttendanceResponse {
  isOwner: boolean;
  userName: string;
  today: string;
  todayRow: AttendanceRecord | null;
  own: AttendanceRecord[];
  all: AttendanceRecord[];
}

interface AttendanceButtonProps {
  isOwner: boolean;
  userName: string;
}

const timeFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function timeOf(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : timeFormatter.format(date);
}

function hoursOf(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return faNumber(rounded);
}

export function AttendanceButton({ isOwner, userName }: AttendanceButtonProps) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<AttendanceResponse | null>(null);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Guest (outside worker) form — managers only.
  const [guestName, setGuestName] = useState("");
  const [guestDate, setGuestDate] = useState("");
  const [guestHours, setGuestHours] = useState("");
  const [guestNote, setGuestNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/attendance", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as
        | (AttendanceResponse & { error?: string })
        | null;
      if (!response.ok || !payload) {
        setError(payload?.error ?? "دریافت اطلاعات تردد ناموفق بود.");
        return;
      }
      setData(payload);
      setToday((current) => current || payload.today);
      setGuestDate((current) => current || payload.today);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNotice(null);
    void load();
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  async function submitSelf(action: "in" | "out") {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/attendance/self", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error ?? "ثبت تردد ناموفق بود.");
        await load();
        return;
      }
      setNotice(action === "in" ? "ساعت ورود ثبت شد." : "ساعت خروج ثبت شد.");
      await load();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function submitGuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/attendance/guests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          personName: guestName,
          workDate: guestDate,
          hours: guestHours,
          note: guestNote,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error ?? "ثبت تردد مهمان ناموفق بود.");
        return;
      }
      setNotice("تردد مهمان ثبت شد.");
      setGuestName("");
      setGuestHours("");
      setGuestNote("");
      await load();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function removeRecord(record: AttendanceRecord) {
    const label =
      record.kind === "guest"
        ? `تردد «${record.personName}» در ${formatFaDate(record.workDate)}`
        : `تردد «${record.personName}» در ${formatFaDate(record.workDate)}`;
    if (!window.confirm(`${label} حذف شود؟`)) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(
        `/api/admin/attendance?id=${encodeURIComponent(record.id)}`,
        { method: "DELETE" },
      );
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error ?? "حذف رکورد ناموفق بود.");
        return;
      }
      setNotice("رکورد تردد حذف شد.");
      await load();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  const isOwnerView = data?.isOwner ?? isOwner;
  const todayRow = data?.todayRow ?? null;
  const rows = isOwnerView ? (data?.all ?? []) : (data?.own ?? []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        </svg>
        کنترل تردد
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-plum-deep/40 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="کنترل تردد"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-plum/10 bg-[#fdf9f5] dark:bg-[#1a1324] p-5 shadow-2xl md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[0.62rem] tracking-[0.22em] text-plum/70">ATTENDANCE</p>
                <h2 className="mt-1.5 text-lg font-semibold text-plum-deep">کنترل تردد</h2>
                <p className="mt-1 text-[0.74rem] leading-6 text-ink-soft">
                  {userName} — {today ? formatJalaliDate(today) : "امروز"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن"
                className="grid h-9 w-9 place-items-center rounded-xl border border-plum/10 bg-white text-ink-soft transition hover:bg-lilac-soft hover:text-plum"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.78rem] text-red-700">
                {error}
              </p>
            )}
            {notice && (
              <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[0.78rem] text-emerald-700">
                {notice}
              </p>
            )}

            <section className="mt-5 rounded-3xl border border-plum/10 bg-white/85 p-4 md:p-5">
              <h3 className="text-sm font-semibold text-plum-deep">ورود و خروج من</h3>
              <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
                هر کاربر فقط ورود و خروج خودش را ثبت می‌کند. ساعت از وقت سرور گرفته می‌شود.
              </p>

              {loading && !data ? (
                <p className="mt-4 text-[0.78rem] text-ink-soft">در حال بارگذاری…</p>
              ) : !todayRow ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => submitSelf("in")}
                    disabled={busy || loading}
                    className="btn btn-primary btn-sm"
                  >
                    ثبت ورود
                  </button>
                  <span className="text-[0.72rem] text-ink-soft">امروز هنوز ورود ثبت نشده است.</span>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <div className="rounded-2xl bg-mint/40 px-3.5 py-2 text-[0.78rem] text-plum-deep">
                    ورود: <span className="font-semibold">{timeOf(todayRow.checkInAt)}</span>
                  </div>
                  {todayRow.checkOutAt ? (
                    <>
                      <div className="rounded-2xl bg-blush/40 px-3.5 py-2 text-[0.78rem] text-plum-deep">
                        خروج: <span className="font-semibold">{timeOf(todayRow.checkOutAt)}</span>
                      </div>
                      <div className="rounded-2xl bg-lilac-soft/70 px-3.5 py-2 text-[0.78rem] text-plum-deep">
                        کارکرد: <span className="font-semibold">{hoursOf(todayRow.hours)}</span> ساعت
                      </div>
                      <span className="text-[0.72rem] text-ink-soft">ورود و خروج امروز ثبت شد.</span>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => submitSelf("out")}
                        disabled={busy || loading}
                        className="btn btn-primary btn-sm"
                      >
                        ثبت خروج
                      </button>
                      <span className="text-[0.72rem] text-ink-soft">
                        الان در حال کار هستید؛ هنگام رفتن «ثبت خروج» را بزنید.
                      </span>
                    </>
                  )}
                </div>
              )}
            </section>

            {isOwnerView && (
              <section className="mt-5 rounded-3xl border border-plum/10 bg-white/85 p-4 md:p-5">
                <h3 className="text-sm font-semibold text-plum-deep">ثبت تردد افراد متفرقه (مدیر)</h3>
                <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
                  برای افراد ساعتی مثل راننده یا کارگر روزمزد: نام و نام خانوادگی، تاریخ و مدت
                  کارکرد را ثبت کنید.
                </p>
                <form onSubmit={submitGuest} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="field sm:col-span-2">
                    <label htmlFor="att-name" className="label">نام و نام خانوادگی</label>
                    <input
                      id="att-name"
                      value={guestName}
                      onChange={(event) => setGuestName(event.target.value)}
                      className="input"
                      placeholder="مثلاً علی رضایی"
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="att-date" className="label">تاریخ</label>
                    <JalaliDatePicker id="att-date" value={guestDate} onChange={setGuestDate} />
                  </div>
                  <div className="field">
                    <label htmlFor="att-hours" className="label">مدت کارکرد (ساعت)</label>
                    <input
                      id="att-hours"
                      value={guestHours}
                      onChange={(event) => setGuestHours(event.target.value)}
                      className="input"
                      dir="ltr"
                      inputMode="decimal"
                      placeholder="مثلاً ۴"
                      required
                    />
                  </div>
                  <div className="field sm:col-span-2 lg:col-span-3">
                    <label htmlFor="att-note" className="label">توضیح (اختیاری)</label>
                    <input
                      id="att-note"
                      value={guestNote}
                      onChange={(event) => setGuestNote(event.target.value)}
                      className="input"
                      placeholder="مثلاً رانندهٔ حمل بار"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={busy} className="btn btn-primary btn-sm w-full">
                      ثبت تردد مهمان
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="mt-5 overflow-hidden rounded-3xl border border-plum/10 bg-white/85">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-4 py-3.5">
                <h3 className="text-sm font-semibold text-plum-deep">
                  {isOwnerView ? "همهٔ ثبت‌های تردد" : "سابقهٔ تردد من"}
                </h3>
                <span className="text-[0.68rem] text-ink-soft">
                  {faNumber(rows.length)} ردیف
                </span>
              </div>
              {loading && !data ? (
                <p className="px-4 py-8 text-center text-sm text-ink-soft">در حال بارگذاری…</p>
              ) : rows.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-ink-soft">
                  هنوز ترددی ثبت نشده است.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-right">
                    <thead className="bg-cream/60 text-[0.68rem] text-ink-soft">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">تاریخ</th>
                        <th className="px-3 py-2.5 font-medium">نام</th>
                        <th className="px-3 py-2.5 font-medium">نوع</th>
                        <th className="px-3 py-2.5 font-medium">ورود</th>
                        <th className="px-3 py-2.5 font-medium">خروج</th>
                        <th className="px-3 py-2.5 font-medium">کارکرد (ساعت)</th>
                        <th className="px-3 py-2.5 font-medium">توضیح</th>
                        {isOwnerView && <th className="px-3 py-2.5 font-medium" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-plum/6 text-[0.76rem]">
                      {rows.map((row) => (
                        <tr key={row.id}>
                          <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">
                            {formatFaDate(row.workDate)}
                          </td>
                          <td className="px-3 py-2.5 text-ink">{row.personName}</td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[0.64rem] ${
                                row.kind === "guest"
                                  ? "bg-sand/70 text-plum-deep"
                                  : "bg-lilac-soft/70 text-plum-deep"
                              }`}
                            >
                              {row.kind === "guest" ? "مهمان" : "کاربر"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">
                            {row.kind === "guest" ? "—" : timeOf(row.checkInAt)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-ink-soft">
                            {row.kind === "guest" ? "—" : timeOf(row.checkOutAt)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-ink">
                            {row.hours > 0 ? hoursOf(row.hours) : row.kind === "self" && row.checkInAt && !row.checkOutAt ? "در حال کار" : "—"}
                          </td>
                          <td className="px-3 py-2.5 text-[0.72rem] text-ink-soft">{row.note || "—"}</td>
                          {isOwnerView && (
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => removeRecord(row)}
                                disabled={busy}
                                className="text-[0.7rem] text-red-600 hover:underline"
                              >
                                حذف
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
