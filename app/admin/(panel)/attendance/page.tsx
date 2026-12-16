import Link from "next/link";
import { requireOwnerPage } from "@/lib/admin-access";
import {
  listAttendanceRange,
  weekStartIso,
  type AttendanceRecord,
} from "@/lib/attendance";
import {
  addDaysIso,
  isValidIsoDate,
  monthStartIso,
  todayIso,
} from "@/lib/accounting/utils";
import { faNumber, formatFaDate } from "@/lib/format";
import { AttendanceReportFilter } from "@/components/admin/attendance-report-filter";

function normalizeSearch(value: string): string {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\s]+/g, " ")
    .trim()
    .toLowerCase();
}

export const dynamic = "force-dynamic";

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function tehranTime(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return timeFormatter.format(date);
}

function faHours(value: number): string {
  return faNumber(Math.round(value * 100) / 100);
}

interface EmployeeSummary {
  key: string;
  name: string;
  days: number;
  hours: number;
  open: number;
}

function summarise(rows: AttendanceRecord[]): EmployeeSummary[] {
  const map = new Map<string, EmployeeSummary>();
  for (const row of rows) {
    if (row.kind !== "self") continue;
    const key = row.userId || row.personName;
    const current = map.get(key) ?? {
      key,
      name: row.personName || "بدون نام",
      days: 0,
      hours: 0,
      open: 0,
    };
    current.name = row.personName || current.name;
    current.days += 1;
    current.hours += row.hours;
    if (!row.checkOutAt) current.open += 1;
    map.set(key, current);
  }
  return [...map.values()].sort(
    (a, b) => b.hours - a.hours || a.name.localeCompare(b.name, "fa"),
  );
}

export default async function AttendanceReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOwnerPage();
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const today = todayIso();
  const weekStart = weekStartIso(today);
  const monthStart = monthStartIso(today);

  let from = pick("from");
  let to = pick("to");
  if (!from || !isValidIsoDate(from)) from = monthStart;
  if (!to || !isValidIsoDate(to)) to = today;
  if (from > to) [from, to] = [to, from];

  const q = (pick("q") ?? "").trim();
  const needle = normalizeSearch(q);

  const rows = await listAttendanceRange(from, to);
  const allSelfRows = rows.filter((row) => row.kind === "self");
  const selfRows = needle
    ? allSelfRows.filter((row) => normalizeSearch(row.personName).includes(needle))
    : allSelfRows;
  const guestRows = rows.filter((row) => row.kind === "guest");
  const employees = summarise(selfRows);
  const selfHours = employees.reduce((sum, item) => sum + item.hours, 0);
  const guestHours = guestRows.reduce((sum, item) => sum + item.hours, 0);

  const presets = [
    { label: "امروز", from: today, to: today },
    { label: "این هفته", from: weekStart, to: today },
    { label: "این ماه", from: monthStart, to: today },
    { label: "۳۰ روز اخیر", from: addDaysIso(today, -29), to: today },
  ];

  const cards = [
    { label: "کارکرد کارمندان", value: `${faHours(selfHours)} ساعت`, hint: `${faNumber(employees.length)} نفر` },
    { label: "تعداد روزهای حضور", value: faNumber(selfRows.length), hint: `${faNumber(selfRows.filter((r) => !r.checkOutAt).length)} ردیف بدون خروج` },
    { label: "کارکرد افراد متفرقه", value: `${faHours(guestHours)} ساعت`, hint: `${faNumber(guestRows.length)} ردیف` },
    { label: "بازهٔ گزارش", value: `${formatFaDate(from)}`, hint: `تا ${formatFaDate(to)}` },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">MANAGE — ATTENDANCE REPORT</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            گزارش کنترل تردد
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            کارکرد هر کارمند و تردد افراد متفرقه در روز، هفته، ماه یا بازهٔ انتخابی.
          </p>
        </div>
        <Link href="/admin" className="btn btn-ghost">
          بازگشت به داشبورد
        </Link>
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((preset) => {
            const active = from === preset.from && to === preset.to;
            return (
              <Link
                key={preset.label}
                href={`/admin/attendance?from=${preset.from}&to=${preset.to}${
                  q ? `&q=${encodeURIComponent(q)}` : ""
                }`}
                className={`rounded-full border px-4 py-2 text-[0.78rem] transition ${
                  active
                    ? "border-plum bg-plum text-white"
                    : "border-plum/15 bg-white/70 text-plum-deep hover:bg-white hover:text-plum"
                }`}
              >
                {preset.label}
              </Link>
            );
          })}
        </div>
        <AttendanceReportFilter from={from} to={to} q={q} />
        {q && (
          <p className="mt-3 text-[0.74rem] text-ink-soft">
            نتیجهٔ جستجو برای «{q}»: {faNumber(selfRows.length)} ردیف از {faNumber(allSelfRows.length)} ردیف.{" "}
            <Link
              href={`/admin/attendance?from=${from}&to=${to}`}
              className="text-plum hover:underline"
            >
              حذف جستجو
            </Link>
          </p>
        )}
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-3xl border border-plum/10 bg-gradient-to-br from-lilac-soft to-white p-5"
          >
            <p className="text-[0.72rem] text-ink-soft">{card.label}</p>
            <p className="mt-3 text-[1.35rem] font-semibold leading-tight text-plum-deep">
              {card.value}
            </p>
            <p className="mt-2 text-[0.68rem] text-ink-soft/70">{card.hint}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">جمع کارکرد کارمندان</h2>
          <span className="text-[0.7rem] text-ink-soft">
            {faNumber(employees.length)} نفر — {faHours(selfHours)} ساعت
          </span>
        </div>
        {employees.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">
            {q
              ? "برای این نام در بازهٔ انتخابی ترددی ثبت نشده است."
              : "در این بازه ترددی برای کارمندان ثبت نشده است."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-start">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">کارمند</th>
                  <th className="px-4 py-3 text-start font-medium">تعداد روز حضور</th>
                  <th className="px-4 py-3 text-start font-medium">جمع کارکرد</th>
                  <th className="px-5 py-3 text-start font-medium">بدون ثبت خروج</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {employees.map((item) => (
                  <tr key={item.key} className="transition hover:bg-cream/60">
                    <td className="px-5 py-3.5 text-[0.84rem] font-medium text-ink">{item.name}</td>
                    <td className="px-4 py-3.5 text-[0.78rem] text-ink-soft">{faNumber(item.days)}</td>
                    <td className="px-4 py-3.5 text-[0.78rem] text-plum-deep">{faHours(item.hours)} ساعت</td>
                    <td className="px-5 py-3.5 text-[0.78rem] text-ink-soft">
                      {item.open > 0 ? faNumber(item.open) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">تردد روزانهٔ کارمندان</h2>
          <span className="text-[0.7rem] text-ink-soft">{faNumber(selfRows.length)} ردیف</span>
        </div>
        {selfRows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">ردیفی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-start">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">تاریخ</th>
                  <th className="px-4 py-3 text-start font-medium">نام</th>
                  <th className="px-4 py-3 text-start font-medium">ورود</th>
                  <th className="px-4 py-3 text-start font-medium">خروج</th>
                  <th className="px-5 py-3 text-start font-medium">کارکرد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {selfRows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-cream/60">
                    <td className="whitespace-nowrap px-5 py-3.5 text-[0.78rem] text-ink">
                      {formatFaDate(row.workDate)}
                    </td>
                    <td className="px-4 py-3.5 text-[0.82rem] text-ink">{row.personName}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[0.78rem] text-ink-soft" dir="ltr">
                      {tehranTime(row.checkInAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[0.78rem] text-ink-soft" dir="ltr">
                      {row.checkOutAt ? tehranTime(row.checkOutAt) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[0.78rem] text-plum-deep">
                      {row.checkOutAt ? `${faHours(row.hours)} ساعت` : "در حال کار"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">تردد افراد متفرقه</h2>
          <span className="text-[0.7rem] text-ink-soft">
            {faNumber(guestRows.length)} ردیف — {faHours(guestHours)} ساعت
          </span>
        </div>
        {guestRows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">
            در این بازه ترددی برای افراد متفرقه ثبت نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-start">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">تاریخ</th>
                  <th className="px-4 py-3 text-start font-medium">نام و نام خانوادگی</th>
                  <th className="px-4 py-3 text-start font-medium">مدت کارکرد</th>
                  <th className="px-4 py-3 text-start font-medium">توضیحات</th>
                  <th className="px-5 py-3 text-start font-medium">ثبت‌کننده</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {guestRows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-cream/60">
                    <td className="whitespace-nowrap px-5 py-3.5 text-[0.78rem] text-ink">
                      {formatFaDate(row.workDate)}
                    </td>
                    <td className="px-4 py-3.5 text-[0.82rem] text-ink">{row.personName}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[0.78rem] text-plum-deep">
                      {faHours(row.hours)} ساعت
                    </td>
                    <td className="px-4 py-3.5 text-[0.74rem] text-ink-soft">{row.note || "—"}</td>
                    <td className="px-5 py-3.5 text-[0.74rem] text-ink-soft">{row.createdByName || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-5 text-[0.7rem] leading-6 text-ink-soft/70">
        کارکرد کارمندان از اختلاف ساعت ورود و خروج محاسبه می‌شود. برای دیدن جزئیات یا حذف رکورد،
        از دکمهٔ «کنترل تردد» در داشبورد استفاده کنید.
      </p>
    </div>
  );
}
