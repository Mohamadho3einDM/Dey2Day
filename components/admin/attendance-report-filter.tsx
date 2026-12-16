"use client";

import { useState } from "react";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";

interface AttendanceReportFilterProps {
  from: string;
  to: string;
  q: string;
}

/** Date range (Jalali calendar) and employee name search form for the attendance report. */
export function AttendanceReportFilter({ from, to, q }: AttendanceReportFilterProps) {
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);
  const [query, setQuery] = useState(q);

  return (
    <form method="get" className="mt-4 flex flex-wrap items-end gap-3">
      <div className="field">
        <label htmlFor="att-report-from" className="label">از تاریخ</label>
        <JalaliDatePicker
          id="att-report-from"
          value={fromDate}
          onChange={setFromDate}
          className="min-w-[11rem]"
        />
        <input type="hidden" name="from" value={fromDate} />
      </div>
      <div className="field">
        <label htmlFor="att-report-to" className="label">تا تاریخ</label>
        <JalaliDatePicker
          id="att-report-to"
          value={toDate}
          onChange={setToDate}
          className="min-w-[11rem]"
        />
        <input type="hidden" name="to" value={toDate} />
      </div>
      <label className="field min-w-[13rem] flex-1">
        <span className="label">جستجوی کارمند</span>
        <input
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="input"
          placeholder="مثلاً نام یا نام خانوادگی"
        />
      </label>
      <button type="submit" className="btn btn-primary btn-sm">
        نمایش گزارش
      </button>
    </form>
  );
}
